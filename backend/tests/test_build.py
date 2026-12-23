from pathlib import Path

import pytest

import build


def point_at(monkeypatch: pytest.MonkeyPatch, source: Path, destination: Path) -> None:
    monkeypatch.setattr(build, "SOURCE", source)
    monkeypatch.setattr(build, "DESTINATION", destination)


def test_copies_markdown_files_and_replaces_stale_ones(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    source, destination = tmp_path / "src", tmp_path / "out" / "projects"
    source.mkdir()
    (source / "a.md").write_text("a", encoding="utf-8")
    (source / "notes.txt").write_text("ignored", encoding="utf-8")
    destination.mkdir(parents=True)
    (destination / "stale.md").write_text("old", encoding="utf-8")
    point_at(monkeypatch, source, destination)

    assert build.main() == 0
    assert [p.name for p in destination.iterdir()] == ["a.md"]


def test_missing_source_fails(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    point_at(monkeypatch, tmp_path / "missing", tmp_path / "out")
    assert build.main() == 1
    assert not (tmp_path / "out").exists()


def test_empty_source_warns_but_succeeds(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    source = tmp_path / "src"
    source.mkdir()
    point_at(monkeypatch, source, tmp_path / "out")
    assert build.main() == 0
    assert (tmp_path / "out").is_dir()
