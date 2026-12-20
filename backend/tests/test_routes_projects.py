from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app

TEMPLATE = (
    "---\nid: {id}\ntitle: T {id}\nsummary: S\ncategory: {category}\ntags: [{tags}]\n"
    "date: {date}\n---\nbody of {id}\n"
)


@pytest.fixture
def client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    rows = [
        ("old", "Data Science", "python, sql", "2023-01-01"),
        ("new", "Machine Learning", "python", "2025-01-01"),
        ("mid", "Machine Learning", "python, pytorch", "2024-01-01"),
    ]
    for id_, category, tags, date in rows:
        (tmp_path / f"{id_}.md").write_text(
            TEMPLATE.format(id=id_, category=category, tags=tags, date=date), encoding="utf-8"
        )
    monkeypatch.setenv("CONTENT_DIR", str(tmp_path))
    with TestClient(app) as c:
        yield c


def test_list_is_newest_first(client: TestClient) -> None:
    response = client.get("/api/projects")
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/json")
    assert [p["id"] for p in response.json()] == ["new", "mid", "old"]
    assert "body" not in response.json()[0]


def test_filter_by_category_and_tags(client: TestClient) -> None:
    response = client.get(
        "/api/projects",
        params={"category": "Machine Learning", "tag": ["Python", "PyTorch"]},
    )
    assert [p["id"] for p in response.json()] == ["mid"]


def test_get_by_id(client: TestClient) -> None:
    response = client.get("/api/projects/mid")
    assert response.status_code == 200
    assert response.json()["body"].startswith("body of mid")


def test_unknown_id_is_404(client: TestClient) -> None:
    response = client.get("/api/projects/nope")
    assert response.status_code == 404
    assert response.json() == {"detail": "Project not found"}


def test_unknown_category_is_422(client: TestClient) -> None:
    assert client.get("/api/projects", params={"category": "Cooking"}).status_code == 422
