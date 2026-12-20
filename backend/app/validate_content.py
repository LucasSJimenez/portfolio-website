"""Validate Project_Content_Files: ``python -m app.validate_content [directory]``."""

import sys
from pathlib import Path

from app.content_loader import load_projects

DEFAULT_DIR = Path(__file__).resolve().parent.parent.parent / "content" / "projects"


def main(argv: list[str] | None = None) -> int:
    args = sys.argv[1:] if argv is None else argv
    directory = Path(args[0]) if args else DEFAULT_DIR
    if not directory.is_dir():
        print(f"error: content directory not found: {directory}", file=sys.stderr)
        return 1
    report = load_projects(directory)
    for err in report.errors:
        print(f"{err.file}: {err.field}: {err.reason}", file=sys.stderr)
    if report.errors:
        print(f"{len(report.errors)} error(s); {len(report.projects)} valid project(s)")
        return 1
    print(f"OK: {len(report.projects)} valid project(s) in {directory}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
