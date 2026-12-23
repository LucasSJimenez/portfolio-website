from pathlib import Path

from app.content_loader import load_projects


def _write(directory: Path, name: str, pid: str = "p-one", extra: str = "", drop: str = "") -> None:
    lines = {
        "id": f"id: {pid}",
        "title": "title: A title",
        "summary": "summary: A summary",
        "category: ": "category: Data Science",
        "tags": "tags: [python]",
        "date": "date: 2026-03-14",
    }
    kept = [v for k, v in lines.items() if k != drop]
    (directory / name).write_text("---\n" + "\n".join(kept) + extra + "\n---\nBody text\n")


def test_loads_valid_file(tmp_path: Path) -> None:
    _write(tmp_path, "a.md", extra="\nfeatured: true")
    report = load_projects(tmp_path)
    assert report.errors == []
    assert report.projects[0].id == "p-one"
    assert report.projects[0].featured is True
    assert report.projects[0].body == "Body text"


def test_ignores_non_markdown_files(tmp_path: Path) -> None:
    (tmp_path / "notes.txt").write_text("x")
    (tmp_path / ".gitkeep").write_text("")
    report = load_projects(tmp_path)
    assert report.projects == [] and report.errors == []


def test_missing_field_reported_and_skipped(tmp_path: Path) -> None:
    _write(tmp_path, "bad.md", drop="title")
    _write(tmp_path, "good.md", pid="good")
    report = load_projects(tmp_path)
    assert [p.id for p in report.projects] == ["good"]
    assert [(e.file, e.field) for e in report.errors] == [("bad.md", "title")]


def test_invalid_value_names_field(tmp_path: Path) -> None:
    _write(tmp_path, "bad.md", pid="Bad Id")
    report = load_projects(tmp_path)
    assert report.projects == []
    assert (report.errors[0].file, report.errors[0].field) == ("bad.md", "id")


def test_unparseable_yaml(tmp_path: Path) -> None:
    (tmp_path / "broken.md").write_text("---\ntitle: [unclosed\n---\nbody\n")
    report = load_projects(tmp_path)
    assert report.projects == []
    assert (report.errors[0].file, report.errors[0].field) == ("broken.md", "front_matter")


def test_missing_front_matter(tmp_path: Path) -> None:
    (tmp_path / "plain.md").write_text("just text\n")
    report = load_projects(tmp_path)
    assert report.projects == []
    assert report.errors[0].file == "plain.md"


def test_duplicate_id_keeps_first_alphabetically(tmp_path: Path) -> None:
    _write(tmp_path, "b.md", pid="same")
    _write(tmp_path, "a.md", pid="same")
    report = load_projects(tmp_path)
    assert len(report.projects) == 1
    assert [(e.file, e.field) for e in report.errors] == [("b.md", "id")]
