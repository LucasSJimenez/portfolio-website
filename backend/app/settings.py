"""Environment-based settings. Call load_settings() once at startup."""

import os
from collections.abc import Mapping
from dataclasses import dataclass, field

REQUIRED_VARIABLES = (
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USERNAME",
    "SMTP_PASSWORD",
    "CONTACT_RECIPIENT",
    "ALLOWED_ORIGIN",
)


class SettingsError(RuntimeError):
    """Raised when required environment variables are missing or invalid."""


@dataclass(frozen=True)
class Settings:
    smtp_host: str
    smtp_port: int
    smtp_username: str
    smtp_password: str = field(repr=False)
    contact_recipient: str
    allowed_origin: str


def load_settings(env: Mapping[str, str] | None = None) -> Settings:
    """Read settings from `env` (default: os.environ), naming every missing variable."""
    source = os.environ if env is None else env
    missing = [name for name in REQUIRED_VARIABLES if not source.get(name, "").strip()]
    if missing:
        raise SettingsError("Missing required environment variables: " + ", ".join(missing))
    try:
        port = int(source["SMTP_PORT"])
    except ValueError:
        raise SettingsError("SMTP_PORT must be an integer") from None
    if not 0 < port < 65536:
        raise SettingsError("SMTP_PORT must be between 1 and 65535")
    return Settings(
        smtp_host=source["SMTP_HOST"].strip(),
        smtp_port=port,
        smtp_username=source["SMTP_USERNAME"],
        smtp_password=source["SMTP_PASSWORD"],
        contact_recipient=source["CONTACT_RECIPIENT"].strip(),
        allowed_origin=source["ALLOWED_ORIGIN"].strip(),
    )
