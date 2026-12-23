"""Vercel build step: copy the repo-root project content into the backend service.

Vercel bundles only the backend service root (``backend/``) into the deployed
function, but the project files live in ``content/projects`` at the repo root.
This copies them to ``backend/content/projects``, where ``app.project_store``
looks first. The copy is git-ignored and recreated on every build.

Run from anywhere: ``python backend/build.py``. Exits non-zero when the source
directory is missing, so a broken deploy fails at build
time instead of serving an empty portfolio. An empty source directory only warns.
"""

import shutil
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
SOURCE = BACKEND_DIR.parent / "content" / "projects"
DESTINATION = BACKEND_DIR / "content" / "projects"


def main() -> int:
    if not SOURCE.is_dir():
        print(f"error: content directory not found: {SOURCE}", file=sys.stderr)
        return 1
    files = sorted(SOURCE.glob("*.md"))
    if not files:
        print(f"warning: no Markdown project files in {SOURCE}", file=sys.stderr)
    if DESTINATION.exists():
        shutil.rmtree(DESTINATION)
    DESTINATION.mkdir(parents=True)
    for file in files:
        shutil.copy2(file, DESTINATION / file.name)
    print(f"Copied {len(files)} project file(s) to {DESTINATION}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
