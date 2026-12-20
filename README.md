# Portfolio Website

## Overview
A personal portfolio site showcasing data science, machine learning, and AI engineering projects. A frontend serves the pages, and a backend serves project data from content files and accepts contact messages.

## Folder layout
- `frontend/` - browser UI
- `backend/` - Project API and Contact API
- `content/projects/` - one content file per project
- `.github/workflows/` - CI pipeline

## Install
Backend (Python 3.15, see `backend/.python-version`), from `backend/`:
```
uv venv --python 3.15 .venv
uv pip install --python .venv\Scripts\python.exe -e . --group dev
```
Frontend: TBD

## Run
Backend, from `backend/`: `.venv\Scripts\python.exe -m uvicorn app.main:app --reload` (health check at `GET /api/health`). The app reads its settings from environment variables at startup and exits if any are missing: `ALLOWED_ORIGIN` (the frontend origin allowed by CORS) and `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `CONTACT_RECIPIENT`. See `.env.example` for values. Uvicorn does not load `.env` on its own, so export them in the shell first (or pass `--env-file ../.env`).

Frontend: TBD

## Test
Backend, from `backend/`: `.venv\Scripts\python.exe -m pytest`, `-m ruff check .`, `-m mypy app`.

Frontend: TBD

## Build
TBD

## Deployment
TBD

## Backend Python 3.15 check (task 1.2)
Verified on 2026-12-20 with CPython 3.15.3 (installed via uv) on Windows:
- Installed and imported without errors: fastapi 0.168.3, uvicorn 0.58.0, pydantic 2.14.4, python-frontmatter 1.3.0, PyYAML 6.0.5, pytest 9.2.0, hypothesis 6.177.1, httpx 0.29.0, ruff 0.17.8, mypy 2.5.0.
- `pytest` (health endpoint test), `ruff check`, and `mypy --strict app` pass on 3.15.3.
- Render: [its Python version docs](https://render.com/docs/python-version) say the default is 3.14.10 and that any released version from 3.7.3 can be set with `PYTHON_VERSION` or a `.python-version` file (patch may be omitted in the file). They do not list 3.15 explicitly, so 3.15 is expected to work but is not confirmed until a deploy. Render reads `.python-version` from the repo root. Because ours is in `backend/`, set the service root directory to `backend` or set `PYTHON_VERSION=3.15.x` on the service. If the deploy rejects 3.15, report to the Owner before falling back (Docker with 3.15 is the documented alternative).

## Configuration
Copy `.env.example` to `.env` and fill in values. Never commit `.env` files.
