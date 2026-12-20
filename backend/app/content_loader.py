"""Load and validate Project_Content_Files (Markdown with YAML front matter)."""

import logging
from pathlib import Path
from typing import Any

import frontmatter
from pydantic import ValidationError

from app.models import LoadError, LoadReport, ProjectDetail

logger = logging.getLogger(__name__)


def _field_name(loc: tuple[int | str, ...]) -> str:
    return str(loc[0]) if loc else "front_matter"


def load_projects(directory: Path | str) -> LoadReport:
    """Load every ``*.md`` file in ``directory`` in alphabetical order.

    Invalid files are skipped and reported. For duplicate ids the first file wins.
    """
    projects: list[ProjectDetail] = []
    errors: list[LoadError] = []
    seen: dict[str, str] = {}

    def fail(file: str, field: str, reason: str) -> None:
        logger.warning("Invalid project file %s (field %s): %s", file, field, reason)
        errors.append(LoadError(file=file, field=field, reason=reason))

    files = sorted(
        (p for p in Path(directory).iterdir() if p.is_file() and p.suffix == ".md"),
        key=lambda p: p.name,
    )
    for path in files:
        try:
            post = frontmatter.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:  # noqa: BLE001 - YAML/decode errors vary by parser
            fail(path.name, "front_matter", f"cannot parse front matter: {exc}")
            continue
        metadata: Any = post.metadata
        if not isinstance(metadata, dict):
            fail(path.name, "front_matter", "front matter must be a mapping")
            continue
        try:
            project = ProjectDetail.model_validate({**metadata, "body": post.content})
        except ValidationError as exc:
            first = exc.errors()[0]
            fail(path.name, _field_name(first["loc"]), first["msg"])
            continue
        if project.id in seen:
            fail(
                path.name,
                "id",
                f"duplicate id '{project.id}' (first defined in {seen[project.id]})",
            )
            continue
        seen[project.id] = path.name
        projects.append(project)
    return LoadReport(projects=projects, errors=errors)
