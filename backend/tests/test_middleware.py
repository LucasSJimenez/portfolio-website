from fastapi.testclient import TestClient

from app.mailer import FakeMailer
from app.main import create_app
from app.middleware import SECURITY_HEADERS

ORIGIN = "http://localhost:5173"


def make_client() -> TestClient:
    application = create_app(mailer=FakeMailer(), allowed_origin=ORIGIN)

    @application.get("/boom")
    def boom() -> None:
        raise RuntimeError("secret internal detail")

    return TestClient(application, raise_server_exceptions=False)


def test_security_headers_on_success_and_404() -> None:
    with make_client() as client:
        for path in ("/api/health", "/nope"):
            response = client.get(path)
            for name, value in SECURITY_HEADERS.items():
                assert response.headers[name] == value
        assert client.get("/nope").status_code == 404


def test_allowed_origin_gets_cors_header() -> None:
    with make_client() as client:
        response = client.get("/api/health", headers={"Origin": ORIGIN})
        assert response.headers["access-control-allow-origin"] == ORIGIN


def test_disallowed_origin_gets_no_cors_header() -> None:
    with make_client() as client:
        response = client.get("/api/health", headers={"Origin": "http://evil.example"})
        assert "access-control-allow-origin" not in response.headers


def test_preflight_has_security_headers() -> None:
    with make_client() as client:
        response = client.options(
            "/api/contact",
            headers={
                "Origin": ORIGIN,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            },
        )
        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == ORIGIN
        assert response.headers["x-content-type-options"] == "nosniff"


def test_unhandled_exception_returns_generic_500_with_headers() -> None:
    with make_client() as client:
        response = client.get("/boom")
        assert response.status_code == 500
        assert response.json() == {"detail": "Internal error"}
        assert "secret internal detail" not in response.text
        assert "Traceback" not in response.text
        hsts = SECURITY_HEADERS["Strict-Transport-Security"]
        assert response.headers["strict-transport-security"] == hsts
