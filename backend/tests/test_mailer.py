import smtplib
from typing import Any, ClassVar, Self

import pytest

from app.mailer import DeliveryError, FakeMailer, SmtpMailer, build_email
from app.models import ContactMessage
from app.settings import Settings


def make_settings(port: int = 587) -> Settings:
    return Settings("smtp.example.com", port, "user@example.com", "pw", "me@example.com", "x")


MSG = ContactMessage(name="Ann <b>", email="ann@example.com", message="hi & <script>x</script>")


class FakeSMTP:
    instances: ClassVar[list[FakeSMTP]] = []
    fail = False

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        self.calls: list[str] = []
        self.sent: Any = None
        FakeSMTP.instances.append(self)

    def __enter__(self) -> Self:
        return self

    def __exit__(self, *args: object) -> None:
        return None

    def starttls(self, **kwargs: Any) -> None:
        self.calls.append("starttls")

    def login(self, *args: Any) -> None:
        if FakeSMTP.fail:
            raise smtplib.SMTPAuthenticationError(535, b"bad pw")
        self.calls.append("login")

    def send_message(self, msg: Any) -> None:
        self.calls.append("send")
        self.sent = msg


@pytest.fixture(autouse=True)
def patch_smtp(monkeypatch: pytest.MonkeyPatch) -> None:
    FakeSMTP.instances = []
    FakeSMTP.fail = False
    monkeypatch.setattr(smtplib, "SMTP", FakeSMTP)
    monkeypatch.setattr(smtplib, "SMTP_SSL", FakeSMTP)


def test_html_body_is_escaped() -> None:
    email = build_email(MSG, "a@b.c", "me@example.com")
    html = email.get_body(("html",)).get_content()  # type: ignore[union-attr]
    assert "<script>" not in html
    assert "&lt;script&gt;" in html
    assert "&amp;" in html
    assert email["Reply-To"] == "ann@example.com"


def test_starttls_flow() -> None:
    SmtpMailer(make_settings(587)).send(MSG)
    assert FakeSMTP.instances[0].calls == ["starttls", "login", "send"]


def test_ssl_flow_on_465() -> None:
    SmtpMailer(make_settings(465)).send(MSG)
    assert FakeSMTP.instances[0].calls == ["login", "send"]


def test_smtp_failure_wrapped_without_password() -> None:
    FakeSMTP.fail = True
    with pytest.raises(DeliveryError) as info:
        SmtpMailer(make_settings()).send(MSG)
    assert "pw" not in str(info.value)


def test_os_error_wrapped(monkeypatch: pytest.MonkeyPatch) -> None:
    def boom(*args: Any, **kwargs: Any) -> None:
        raise OSError("down")

    monkeypatch.setattr(smtplib, "SMTP", boom)
    with pytest.raises(DeliveryError):
        SmtpMailer(make_settings()).send(MSG)


def test_crlf_in_header_rejected() -> None:
    bad = ContactMessage.model_construct(name="a\r\nBcc: x@y.z", email="a@b.co", message="m")
    with pytest.raises(DeliveryError):
        SmtpMailer(make_settings()).send(bad)
    assert FakeSMTP.instances == []


def test_fake_mailer() -> None:
    fake = FakeMailer()
    fake.send(MSG)
    assert fake.sent == [MSG]
    with pytest.raises(DeliveryError):
        FakeMailer(fail=True).send(MSG)
