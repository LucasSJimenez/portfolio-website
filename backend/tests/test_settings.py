import pytest

from app.settings import REQUIRED_VARIABLES, SettingsError, load_settings

VALID = {
    "SMTP_HOST": "smtp.example.com",
    "SMTP_PORT": "587",
    "SMTP_USERNAME": "user",
    "SMTP_PASSWORD": "secret",
    "CONTACT_RECIPIENT": "me@example.com",
    "ALLOWED_ORIGIN": "http://localhost:3000",
}


def test_loads_valid_environment() -> None:
    s = load_settings(VALID)
    assert s.smtp_port == 587
    assert s.contact_recipient == "me@example.com"
    assert "secret" not in repr(s)


def test_names_every_missing_variable() -> None:
    env = {k: v for k, v in VALID.items() if k not in ("SMTP_HOST", "ALLOWED_ORIGIN")}
    with pytest.raises(SettingsError) as info:
        load_settings(env)
    assert "SMTP_HOST" in str(info.value)
    assert "ALLOWED_ORIGIN" in str(info.value)
    assert "SMTP_PORT" not in str(info.value)


def test_empty_value_counts_as_missing() -> None:
    with pytest.raises(SettingsError, match="SMTP_PASSWORD"):
        load_settings({**VALID, "SMTP_PASSWORD": ""})


def test_invalid_port() -> None:
    with pytest.raises(SettingsError, match="SMTP_PORT"):
        load_settings({**VALID, "SMTP_PORT": "abc"})


def test_reads_os_environ(monkeypatch: pytest.MonkeyPatch) -> None:
    for name in REQUIRED_VARIABLES:
        monkeypatch.setenv(name, VALID[name])
    assert load_settings().smtp_host == "smtp.example.com"
