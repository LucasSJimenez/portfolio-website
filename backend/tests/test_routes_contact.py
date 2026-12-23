from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from app.mailer import FakeMailer
from app.main import create_app
from app.rate_limiter import RateLimiter

VALID = {"name": "Ada", "email": "ada@example.com", "message": "Hello"}


class Clock:
    def __init__(self) -> None:
        self.now = 0.0

    def __call__(self) -> float:
        return self.now


@pytest.fixture
def mailer() -> FakeMailer:
    return FakeMailer()


@pytest.fixture
def clock() -> Clock:
    return Clock()


@pytest.fixture
def client(mailer: FakeMailer, clock: Clock) -> Iterator[TestClient]:
    app = create_app(mailer=mailer, rate_limiter=RateLimiter(clock=clock))
    with TestClient(app) as c:
        yield c


def test_valid_message_is_sent(client: TestClient, mailer: FakeMailer) -> None:
    response = client.post("/api/contact", json=VALID)
    assert response.status_code == 202
    assert response.json() == {"status": "sent"}
    assert [m.email for m in mailer.sent] == ["ada@example.com"]


def test_invalid_fields_give_422_errors(client: TestClient, mailer: FakeMailer) -> None:
    response = client.post("/api/contact", json={**VALID, "email": "bad", "name": " "})
    assert response.status_code == 422
    assert set(response.json()["errors"]) == {"name", "email"}
    assert mailer.sent == []


@pytest.mark.parametrize("content", ["not json", "[1, 2]"])
def test_non_object_body_is_422(client: TestClient, content: str) -> None:
    response = client.post(
        "/api/contact", content=content, headers={"content-type": "application/json"}
    )
    assert response.status_code == 422
    assert "errors" in response.json()


def test_delivery_failure_is_502(client: TestClient, mailer: FakeMailer) -> None:
    mailer.fail = True
    response = client.post("/api/contact", json=VALID)
    assert response.status_code == 502
    assert response.json() == {"detail": "Delivery failed"}


def test_sixth_request_is_rate_limited(client: TestClient, clock: Clock) -> None:
    for _ in range(5):
        assert client.post("/api/contact", json=VALID).status_code == 202
    response = client.post("/api/contact", json=VALID)
    assert response.status_code == 429
    assert response.json() == {"detail": "Too many requests"}
    assert response.headers["Retry-After"] == "600"
    clock.now = 601
    assert client.post("/api/contact", json=VALID).status_code == 202


def test_forwarded_for_is_ignored_outside_vercel(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("VERCEL", raising=False)
    for i in range(5):
        headers = {"x-forwarded-for": f"203.0.113.{i}"}
        assert client.post("/api/contact", json=VALID, headers=headers).status_code == 202
    headers = {"x-forwarded-for": "203.0.113.99"}
    assert client.post("/api/contact", json=VALID, headers=headers).status_code == 429


def test_rate_limit_is_per_visitor_on_vercel(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("VERCEL", "1")
    first = {"x-forwarded-for": "203.0.113.1, 10.0.0.1"}
    for _ in range(5):
        assert client.post("/api/contact", json=VALID, headers=first).status_code == 202
    assert client.post("/api/contact", json=VALID, headers=first).status_code == 429
    other = {"x-forwarded-for": "203.0.113.2"}
    assert client.post("/api/contact", json=VALID, headers=other).status_code == 202


def test_startup_fails_naming_missing_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("SMTP_HOST")
    with pytest.raises(RuntimeError, match="SMTP_HOST"), TestClient(create_app()):
        pass
