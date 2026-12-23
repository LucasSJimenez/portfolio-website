"""Mail delivery for contact messages."""

import smtplib
import ssl
from email.message import EmailMessage
from html import escape
from typing import Protocol

from app.models import ContactMessage
from app.settings import Settings

SMTP_SSL_PORT = 465
SMTP_TIMEOUT_SECONDS = 10


class DeliveryError(Exception):
    """Raised when a message could not be delivered."""


class Mailer(Protocol):
    def send(self, message: ContactMessage) -> None:
        """Deliver the message to the owner or raise DeliveryError."""
        ...


def _header_safe(value: str, label: str) -> str:
    if "\r" in value or "\n" in value:
        raise DeliveryError(f"{label} contains line breaks")
    return value


def build_html_body(message: ContactMessage) -> str:
    name = escape(message.name, quote=True)
    email = escape(message.email, quote=True)
    text = escape(message.message, quote=True).replace("\r\n", "\n").replace("\n", "<br>\n")
    return (
        "<html><body>"
        f"<p><strong>From:</strong> {name} &lt;{email}&gt;</p>"
        f"<p>{text}</p>"
        "</body></html>"
    )


def build_email(message: ContactMessage, sender: str, recipient: str) -> EmailMessage:
    """Build the outgoing email. Raises DeliveryError on CR/LF in header values."""
    reply_to = _header_safe(message.email, "email")
    name = _header_safe(message.name, "name")
    email = EmailMessage()
    email["From"] = _header_safe(sender, "sender")
    email["To"] = _header_safe(recipient, "recipient")
    email["Reply-To"] = reply_to
    email["Subject"] = f"Portfolio contact from {name}"
    email.set_content(f"From: {message.name} <{message.email}>\n\n{message.message}")
    email.add_alternative(build_html_body(message), subtype="html")
    return email


class SmtpMailer:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def send(self, message: ContactMessage) -> None:
        s = self._settings
        email = build_email(message, s.smtp_username, s.contact_recipient)
        try:
            if s.smtp_port == SMTP_SSL_PORT:
                with smtplib.SMTP_SSL(
                    s.smtp_host,
                    s.smtp_port,
                    timeout=SMTP_TIMEOUT_SECONDS,
                    context=ssl.create_default_context(),
                ) as server:
                    server.login(s.smtp_username, s.smtp_password)
                    server.send_message(email)
            else:
                with smtplib.SMTP(s.smtp_host, s.smtp_port, timeout=SMTP_TIMEOUT_SECONDS) as server:
                    server.starttls(context=ssl.create_default_context())
                    server.login(s.smtp_username, s.smtp_password)
                    server.send_message(email)
        except (smtplib.SMTPException, OSError) as exc:
            # Only the exception type is kept, so credentials never reach logs.
            raise DeliveryError(f"SMTP delivery failed: {type(exc).__name__}") from None


class FakeMailer:
    """Test double that records messages, or fails when `fail` is set."""

    def __init__(self, fail: bool = False) -> None:
        self.fail = fail
        self.sent: list[ContactMessage] = []

    def send(self, message: ContactMessage) -> None:
        if self.fail:
            raise DeliveryError("fake delivery failure")
        self.sent.append(message)
