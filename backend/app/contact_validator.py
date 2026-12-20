"""Validation of raw contact form fields into a field-to-error map."""

from typing import Any

from app.models import EMAIL_RE, MAX_MESSAGE_LENGTH


def validate_contact(name: Any, email: Any, message: Any) -> dict[str, str]:
    """Return a map of invalid field names to error messages (empty if valid)."""
    errors: dict[str, str] = {}
    if not isinstance(name, str) or not name.strip():
        errors["name"] = "Name is required."
    if not isinstance(email, str) or not EMAIL_RE.match(email):
        errors["email"] = "Enter a valid email address."
    if not isinstance(message, str) or not message.strip():
        errors["message"] = "Message is required."
    elif len(message) > MAX_MESSAGE_LENGTH:
        errors["message"] = f"Message must be at most {MAX_MESSAGE_LENGTH} characters."
    return errors
