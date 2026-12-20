import pytest

SMTP_ENV = {
    "SMTP_HOST": "smtp.example.test",
    "SMTP_PORT": "587",
    "SMTP_USERNAME": "user@example.test",
    "SMTP_PASSWORD": "secret",
    "CONTACT_RECIPIENT": "owner@example.test",
    "ALLOWED_ORIGIN": "http://localhost:5173",
}


@pytest.fixture(autouse=True)
def smtp_env(monkeypatch: pytest.MonkeyPatch) -> None:
    """Provide required settings so the app can start in tests."""
    for key, value in SMTP_ENV.items():
        monkeypatch.setenv(key, value)
