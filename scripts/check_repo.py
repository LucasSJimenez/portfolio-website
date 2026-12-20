"""Repository smoke check. Standard library only. Run from anywhere:

    python scripts/check_repo.py

Checks the README sections, the .gitignore entries, and that every environment
variable the backend or frontend reads is listed in .env.example. Exits 1 and
prints one line per problem when a check fails.

Backend variables come from two sources, merged:
  * ``REQUIRED_VARIABLES`` in backend/app/settings.py, read with ``ast``. This
    is the explicit list the app validates at startup, so it cannot drift.
  * Every string literal passed to ``os.environ[...]``, ``os.environ.get(...)``
    or ``os.getenv(...)`` under backend/app, found with ``ast``. This catches
    optional variables such as CONTENT_DIR that nobody added to the list.
``ast`` is used instead of a regex so comments and docstrings that mention a
variable name are not counted. A line in .env.example counts whether or not it
is commented out, so optional variables can be documented as ``# NAME=value``.
"""

from __future__ import annotations

import ast
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

README_HEADINGS = (
    "Overview",
    "Folder layout",
    "Install",
    "Run",
    "Test",
    "Build",
    "Content authoring",
    "Environment variables",
    "Deployment",
    "GitHub secrets",
    "Custom domain",
)

GITIGNORE_ENTRIES = (".env", "node_modules/", ".next/", "__pycache__/", ".venv/", "!.env.example")

FRONTEND_SUFFIXES = {".ts", ".tsx", ".js", ".mjs", ".cjs"}
FRONTEND_SKIP_DIRS = {"node_modules", ".next", "coverage", "playwright-report", "test-results"}


def _read(path: Path, problems: list[str]) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except OSError as exc:
        problems.append(f"{path.relative_to(ROOT)}: cannot read file ({exc.strerror})")
        return ""


def check_readme(problems: list[str]) -> None:
    text = _read(ROOT / "README.md", problems)
    if not text:
        return
    headings = {
        m.group(1).strip().lower() for m in re.finditer(r"^#{1,6}\s+(.+?)\s*$", text, re.MULTILINE)
    }
    for heading in README_HEADINGS:
        if heading.lower() not in headings:
            problems.append(f"README.md: missing section '{heading}'")
    if re.search(r"\bTBD\b", text):
        problems.append("README.md: contains a 'TBD' placeholder")


def check_gitignore(problems: list[str]) -> None:
    text = _read(ROOT / ".gitignore", problems)
    if not text:
        return
    lines = {line.strip() for line in text.splitlines()}
    for entry in GITIGNORE_ENTRIES:
        if entry not in lines and not (entry == ".env" and ".env*" in lines):
            problems.append(f".gitignore: missing entry '{entry}'")


def _environ_name(node: ast.AST) -> str | None:
    """Return the variable name if `node` reads os.environ / os.getenv with a literal."""

    def is_environ(n: ast.AST) -> bool:
        return (
            isinstance(n, ast.Attribute)
            and n.attr == "environ"
            and isinstance(n.value, ast.Name)
            and n.value.id == "os"
        )

    key: ast.AST | None = None
    if isinstance(node, ast.Subscript) and is_environ(node.value):
        key = node.slice
    elif isinstance(node, ast.Call) and node.args:
        func = node.func
        if isinstance(func, ast.Attribute) and (
            (func.attr == "get" and is_environ(func.value))
            or (
                func.attr == "getenv" and isinstance(func.value, ast.Name) and func.value.id == "os"
            )
        ):
            key = node.args[0]
    if isinstance(key, ast.Constant) and isinstance(key.value, str):
        return key.value
    return None


def backend_variables(problems: list[str]) -> set[str]:
    names: set[str] = set()
    settings_path = ROOT / "backend" / "app" / "settings.py"
    found_list = False
    for path in sorted((ROOT / "backend" / "app").rglob("*.py")):
        try:
            tree = ast.parse(_read(path, problems))
        except SyntaxError as exc:
            problems.append(f"{path.relative_to(ROOT)}: cannot parse ({exc.msg})")
            continue
        for node in ast.walk(tree):
            name = _environ_name(node)
            if name:
                names.add(name)
            if (
                path == settings_path
                and isinstance(node, ast.Assign)
                and any(
                    isinstance(t, ast.Name) and t.id == "REQUIRED_VARIABLES" for t in node.targets
                )
                and isinstance(node.value, ast.Tuple | ast.List)
            ):
                found_list = True
                names.update(
                    e.value
                    for e in node.value.elts
                    if isinstance(e, ast.Constant) and isinstance(e.value, str)
                )
    if not found_list:
        problems.append("backend/app/settings.py: REQUIRED_VARIABLES tuple not found")
    return names


def frontend_variables() -> set[str]:
    names: set[str] = set()
    frontend = ROOT / "frontend"
    for path in frontend.rglob("*"):
        if path.suffix not in FRONTEND_SUFFIXES or FRONTEND_SKIP_DIRS & set(
            path.relative_to(frontend).parts
        ):
            continue
        if "e2e" in path.parts or ".test." in path.name or ".spec." in path.name:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        names.update(re.findall(r"process\.env\.(NEXT_PUBLIC_[A-Z0-9_]+)", text))
    return names


def check_env_example(problems: list[str]) -> None:
    text = _read(ROOT / ".env.example", problems)
    if not text:
        return
    documented = set(re.findall(r"^\s*#?\s*([A-Z][A-Z0-9_]*)\s*=", text, re.MULTILINE))
    for name in sorted(backend_variables(problems)):
        if name not in documented:
            problems.append(f".env.example: missing backend variable {name}")
    for name in sorted(frontend_variables()):
        if name not in documented:
            problems.append(f".env.example: missing frontend variable {name}")


def main() -> int:
    problems: list[str] = []
    check_readme(problems)
    check_gitignore(problems)
    check_env_example(problems)
    if problems:
        print("Repository check failed:", file=sys.stderr)
        for problem in problems:
            print(f"  - {problem}", file=sys.stderr)
        return 1
    print("Repository check passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
