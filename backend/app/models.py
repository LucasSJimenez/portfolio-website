"""Data models for projects, contact messages, and content load reports."""

import re
from datetime import date as Date
from enum import StrEnum
from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field, HttpUrl

SLUG_PATTERN = r"^[a-z0-9]+(-[a-z0-9]+)*$"
MAX_MESSAGE_LENGTH = 5000
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$")


def _non_blank(value: str) -> str:
    if not value.strip():
        raise ValueError("must not be empty")
    return value


def _tags_valid(tags: list[str]) -> list[str]:
    if any(tag != tag.lower() or not tag.strip() for tag in tags):
        raise ValueError("tags must be non-empty and lowercase")
    if len(set(tags)) != len(tags):
        raise ValueError("tags must be unique")
    return tags


def _email_valid(value: str) -> str:
    if not _EMAIL_RE.match(value):
        raise ValueError("must be a well-formed email address")
    return value


NonBlank = Annotated[str, AfterValidator(_non_blank)]


class Category(StrEnum):
    DATA_SCIENCE = "Data Science"
    MACHINE_LEARNING = "Machine Learning"
    AI_ENGINEERING = "AI Engineering"


class ProjectImage(BaseModel):
    src: str
    alt: NonBlank


class ProjectSummary(BaseModel):
    id: Annotated[str, Field(pattern=SLUG_PATTERN)]
    title: NonBlank
    summary: NonBlank
    category: Category
    tags: Annotated[list[str], AfterValidator(_tags_valid)]
    date: Date
    featured: bool = False
    thumbnail: str | None = None


class ProjectDetail(ProjectSummary):
    repo_url: HttpUrl | None = None
    demo_url: HttpUrl | None = None
    images: list[ProjectImage] = []
    body: str


class ContactMessage(BaseModel):
    name: NonBlank
    email: Annotated[str, AfterValidator(_email_valid)]
    message: Annotated[NonBlank, Field(max_length=MAX_MESSAGE_LENGTH)]


class LoadError(BaseModel):
    file: str
    field: str
    reason: str


class LoadReport(BaseModel):
    projects: list[ProjectDetail]
    errors: list[LoadError]
