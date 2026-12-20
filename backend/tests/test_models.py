from typing import Any

import pytest
from pydantic import ValidationError

from app.models import (
    Category,
    ContactMessage,
    LoadError,
    LoadReport,
    ProjectDetail,
    ProjectImage,
    ProjectSummary,
)


def summary_data(**over: Any) -> dict[str, Any]:
    data: dict[str, Any] = {
        "id": "churn-prediction",
        "title": "Churn",
        "summary": "A model.",
        "category": "Machine Learning",
        "tags": ["python", "shap"],
        "date": "2026-03-14",
    }
    data.update(over)
    return data


def test_summary_valid_defaults() -> None:
    s = ProjectSummary(**summary_data())
    assert s.category is Category.MACHINE_LEARNING
    assert s.featured is False
    assert s.thumbnail is None


@pytest.mark.parametrize("bad", ["Bad", "a_b", "-a", "a-", "a--b", "", "a b"])
def test_slug_rejected(bad: str) -> None:
    with pytest.raises(ValidationError):
        ProjectSummary(**summary_data(id=bad))


@pytest.mark.parametrize("field", ["title", "summary"])
@pytest.mark.parametrize("bad", ["", "   "])
def test_blank_text_rejected(field: str, bad: str) -> None:
    with pytest.raises(ValidationError):
        ProjectSummary(**summary_data(**{field: bad}))


@pytest.mark.parametrize("tags", [["Python"], ["a", "a"], [""]])
def test_bad_tags_rejected(tags: list[str]) -> None:
    with pytest.raises(ValidationError):
        ProjectSummary(**summary_data(tags=tags))


def test_unknown_category_rejected() -> None:
    with pytest.raises(ValidationError):
        ProjectSummary(**summary_data(category="Other"))


def test_image_alt_required_non_empty() -> None:
    with pytest.raises(ValidationError):
        ProjectImage(src="/a.png", alt="")
    with pytest.raises(ValidationError):
        ProjectImage(src="/a.png")  # type: ignore[call-arg]


def test_detail_optional_fields() -> None:
    d = ProjectDetail(**summary_data(body="text"))
    assert d.repo_url is None and d.demo_url is None and d.images == []
    d2 = ProjectDetail(
        **summary_data(
            body="x",
            repo_url="https://github.com/o/r",
            images=[{"src": "/a.png", "alt": "chart"}],
        )
    )
    assert str(d2.repo_url).startswith("https://github.com/")
    assert d2.images[0].alt == "chart"
    with pytest.raises(ValidationError):
        ProjectDetail(**summary_data(body="x", demo_url="not a url"))


def test_contact_valid_and_invalid() -> None:
    ContactMessage(name="Ann", email="ann@example.com", message="Hi")
    ContactMessage(name="Ann", email="ann@example.com", message="x" * 5000)
    for bad in (
        {"name": " ", "email": "ann@example.com", "message": "Hi"},
        {"name": "Ann", "email": "nope", "message": "Hi"},
        {"name": "Ann", "email": "ann@example.com", "message": "  "},
        {"name": "Ann", "email": "ann@example.com", "message": "x" * 5001},
    ):
        with pytest.raises(ValidationError):
            ContactMessage(**bad)


def test_load_report() -> None:
    r = LoadReport(
        projects=[],
        errors=[LoadError(file="a.md", field="id", reason="duplicate")],
    )
    assert r.errors[0].field == "id"
