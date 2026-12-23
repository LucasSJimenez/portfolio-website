import pytest

from app.contact_validator import validate_contact

OK = ("Ada", "ada@example.com", "Hello")


def test_valid() -> None:
    assert validate_contact(*OK) == {}


@pytest.mark.parametrize("name", ["", "   ", "\t\n", None, 5])
def test_bad_name(name: object) -> None:
    assert set(validate_contact(name, OK[1], OK[2])) == {"name"}


@pytest.mark.parametrize("email", ["", "a", "a@b", "a@@b.com", "a b@c.com", "a@b..com", None, 3])
def test_bad_email(email: object) -> None:
    assert set(validate_contact(OK[0], email, OK[2])) == {"email"}


@pytest.mark.parametrize("n,valid", [(4999, True), (5000, True), (5001, False)])
def test_message_length_boundaries(n: int, valid: bool) -> None:
    assert (validate_contact(OK[0], OK[1], "a" * n) == {}) is valid


@pytest.mark.parametrize("message", ["", "  \n\t ", None, 1])
def test_bad_message(message: object) -> None:
    assert set(validate_contact(OK[0], OK[1], message)) == {"message"}


def test_all_invalid() -> None:
    assert set(validate_contact(None, "x", " ")) == {"name", "email", "message"}
