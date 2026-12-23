"""In-memory store of valid projects, loaded once at startup."""

import logging
import os
from collections.abc import Iterable, Sequence
from pathlib import Path

from fastapi import Request

from app.content_loader import load_projects
from app.models import Category, LoadError, ProjectDetail, ProjectSummary

logger = logging.getLogger(__name__)

BACKEND_DIR = Path(__file__).resolve().parents[1]
# Copy of the repo-root content made by backend/build.py, so it ships inside the
# deployed backend service (Vercel only bundles the service root).
BUNDLED_CONTENT_DIR = BACKEND_DIR / "content" / "projects"
DEFAULT_CONTENT_DIR = BACKEND_DIR.parent / "content" / "projects"


def resolve_content_dir() -> Path:
    """Content directory.

    ``CONTENT_DIR`` env var, else the bundled copy in ``backend/content/projects``
    when it exists, else the repo-root ``content/projects``.
    """
    override = os.environ.get("CONTENT_DIR")
    if override:
        return Path(override)
    if BUNDLED_CONTENT_DIR.is_dir():
        return BUNDLED_CONTENT_DIR
    return DEFAULT_CONTENT_DIR


def matches(
    project: ProjectSummary,
    category: Category | None = None,
    tags: Iterable[str] = (),
) -> bool:
    """Exact category match (when given) and every requested tag present."""
    if category is not None and project.category != category:
        return False
    return set(tags) <= set(project.tags)


def filter_projects[P: ProjectSummary](
    projects: Iterable[P],
    category: Category | None = None,
    tags: Iterable[str] = (),
) -> ListOf[P]:
    required = set(tags)
    return [p for p in projects if matches(p, category, required)]


type ListOf[T] = list[T]


class ProjectStore:
    def __init__(
        self,
        projects: Iterable[ProjectDetail] = (),
        errors: Sequence[LoadError] = (),
    ) -> None:
        # Newest first; ties broken by id for a stable order.
        ordered = sorted(projects, key=lambda p: p.id)
        ordered.sort(key=lambda p: p.date, reverse=True)
        self._projects = ordered
        self._by_id = {p.id: p for p in ordered}
        self.errors = tuple(errors)

    @classmethod
    def from_directory(cls, directory: Path | str) -> ProjectStore:
        path = Path(directory)
        if not path.is_dir():
            logger.warning("Content directory %s not found; store is empty", path)
            return cls()
        report = load_projects(path)
        return cls(report.projects, report.errors)

    def get(self, project_id: str) -> ProjectDetail | None:
        return self._by_id.get(project_id)

    def list(
        self,
        category: Category | None = None,
        tags: Iterable[str] = (),
    ) -> ListOf[ProjectSummary]:
        return [
            ProjectSummary.model_validate(p.model_dump(include=set(ProjectSummary.model_fields)))
            for p in filter_projects(self._projects, category, tags)
        ]


def get_project_store(request: Request) -> ProjectStore:
    """FastAPI dependency returning the store loaded at startup."""
    store: ProjectStore = request.app.state.project_store
    return store
