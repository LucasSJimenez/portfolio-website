"""Project listing and detail routes."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query

from app.models import Category, ProjectDetail, ProjectSummary
from app.project_store import ProjectStore, get_project_store

router = APIRouter(prefix="/api/projects", tags=["projects"])

StoreDep = Annotated[ProjectStore, Depends(get_project_store)]


@router.get("")
def list_projects(
    store: StoreDep,
    category: Category | None = None,
    tag: Annotated[list[str], Query()] = [],  # noqa: B006 - FastAPI copies defaults
) -> list[ProjectSummary]:
    return store.list(category, [t.lower() for t in tag])


@router.get("/{project_id}")
def get_project(project_id: str, store: StoreDep) -> ProjectDetail:
    project = store.get(project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return project
