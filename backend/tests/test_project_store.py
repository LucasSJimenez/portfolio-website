from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import project_store
from app.main import app
from app.models import Category, ProjectDetail
from app.project_store import ProjectStore, matches


def make(id: str, d: date, category: Category = Category.DATA_SCIENCE, tags=()) -> ProjectDetail:
    return ProjectDetail(
        id=id, title=id, summary="s", category=category, tags=list(tags), date=d, body=""
    )


def test_list_newest_first_with_id_tiebreak() -> None:
    store = ProjectStore(
        [make("b", date(2024, 1, 1)), make("c", date(2025, 1, 1)), make("a", date(2024, 1, 1))]
    )
    assert [p.id for p in store.list()] == ["c", "a", "b"]


def test_get_returns_project_or_none() -> None:
    store = ProjectStore([make("a", date(2024, 1, 1))])
    found = store.get("a")
    assert found is not None and found.id == "a"
    assert store.get("missing") is None


def test_filter_category_and_all_tags() -> None:
    ml = Category.MACHINE_LEARNING
    store = ProjectStore(
        [
            make("a", date(2024, 1, 1), ml, ["x", "y"]),
            make("b", date(2024, 1, 2), ml, ["x"]),
            make("c", date(2024, 1, 3), Category.DATA_SCIENCE, ["x", "y"]),
        ]
    )
    assert [p.id for p in store.list(ml, ["x", "y"])] == ["a"]
    assert [p.id for p in store.list(None, ["x"])] == ["c", "b", "a"]
    assert [p.id for p in store.list(ml)] == ["b", "a"]
    assert matches(make("z", date(2024, 1, 1)), None, [])


def test_content_dir_prefers_env_then_bundled_copy_then_repo_root(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    bundled = tmp_path / "bundled"
    monkeypatch.setattr(project_store, "BUNDLED_CONTENT_DIR", bundled)
    monkeypatch.setattr(project_store, "DEFAULT_CONTENT_DIR", tmp_path / "root")
    monkeypatch.delenv("CONTENT_DIR", raising=False)
    assert project_store.resolve_content_dir() == tmp_path / "root"
    bundled.mkdir()
    assert project_store.resolve_content_dir() == bundled
    monkeypatch.setenv("CONTENT_DIR", str(tmp_path / "custom"))
    assert project_store.resolve_content_dir() == tmp_path / "custom"


def test_missing_directory_gives_empty_store(tmp_path: Path) -> None:
    assert ProjectStore.from_directory(tmp_path / "nope").list() == []


def test_lifespan_loads_store_from_content_dir(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    (tmp_path / "p.md").write_text(
        "---\nid: p\ntitle: P\nsummary: S\ncategory: Data Science\ntags: [a]\n"
        "date: 2024-01-01\n---\nbody\n",
        encoding="utf-8",
    )
    monkeypatch.setenv("CONTENT_DIR", str(tmp_path))
    with TestClient(app) as client:
        assert client.get("/api/health").status_code == 200
        assert [p.id for p in app.state.project_store.list()] == ["p"]


def test_startup_with_empty_content_dir(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("CONTENT_DIR", str(tmp_path))
    with TestClient(app):
        assert app.state.project_store.list() == []
