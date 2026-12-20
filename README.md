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
The frontend runs on Vercel and the backend on Render. `.github/workflows/deploy.yml` runs after the `CI` workflow succeeds on a push to `main` and calls one deploy hook per provider. Automatic Git deploys are off on both, so nothing ships without a green CI run.

### GitHub secrets
Repository Settings > Secrets and variables > Actions:
- `RENDER_DEPLOY_HOOK_URL`: Render service > Settings > Deploy Hook.
- `VERCEL_DEPLOY_HOOK_URL`: Vercel project > Settings > Git > Deploy Hooks (create one for branch `main`).

The deploy job fails with a clear message if either secret is missing, and the secret values are never printed.

### Backend on Render
1. In Render, choose New > Blueprint and select this repository. `render.yaml` defines the service: Python `3.15.3` (via `PYTHON_VERSION`), build `uv sync --no-dev`, start `uvicorn app.main:app`, health check `/api/health`, and `autoDeployTrigger: 'off'`. The service runs from the repo root (no root directory) so the backend can read `content/projects`.
2. Fill in the prompted environment variables: `ALLOWED_ORIGIN` (the public frontend origin, for example `https://www.example.com`), `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `CONTACT_RECIPIENT`.
3. Create the deploy hook and store it as `RENDER_DEPLOY_HOOK_URL`.

### Frontend on Vercel
1. Import the repository and set the project Root Directory to `frontend/`. Enable "Include source files outside of the Root Directory" so the build can read `../content`.
2. `frontend/vercel.json` sets `git.deploymentEnabled` to `false`, which stops Vercel from deploying on Git pushes. Also check Settings > Git that nothing re-enables it.
3. Set environment variables: `NEXT_PUBLIC_API_BASE_URL` (the Render backend URL or its custom domain) and `NEXT_PUBLIC_SITE_URL` (the public site URL).
4. Create the deploy hook and store it as `VERCEL_DEPLOY_HOOK_URL`.

### Custom domain
- Vercel: project > Settings > Domains, add the domain, then create the DNS record Vercel shows (A record for an apex domain, CNAME for a subdomain such as `www`).
- Render: service > Settings > Custom Domains, add for example `api.example.com`, and create the CNAME record Render shows.
- After the domains work, update `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_BASE_URL` and `ALLOWED_ORIGIN` to the new URLs and redeploy.

### HTTPS and failed deploys
Both providers issue and renew TLS certificates automatically for their default and custom domains. If a build or health check fails, the provider keeps the previous version live. A failed hook call fails the deploy workflow run, and the provider dashboard shows the build log.

The first deploy needs a manual check: Render's docs do not list Python 3.15 yet, so confirm the build uses it.

## Backend Python 3.15 check (task 1.2)
Verified on 2026-12-20 with CPython 3.15.3 (installed via uv) on Windows:
- Installed and imported without errors: fastapi 0.168.3, uvicorn 0.58.0, pydantic 2.14.4, python-frontmatter 1.3.0, PyYAML 6.0.5, pytest 9.2.0, hypothesis 6.177.1, httpx 0.29.0, ruff 0.17.8, mypy 2.5.0.
- `pytest` (health endpoint test), `ruff check`, and `mypy --strict app` pass on 3.15.3.
- Render: [its Python version docs](https://render.com/docs/python-version) say the default is 3.14.10 and that any released version from 3.7.3 can be set with `PYTHON_VERSION` or a `.python-version` file (patch may be omitted in the file). They do not list 3.15 explicitly, so 3.15 is expected to work but is not confirmed until a deploy. Render reads `.python-version` from the repo root. Because ours is in `backend/`, set the service root directory to `backend` or set `PYTHON_VERSION=3.15.x` on the service. If the deploy rejects 3.15, report to the Owner before falling back (Docker with 3.15 is the documented alternative).

## Configuration
Copy `.env.example` to `.env` and fill in values. Never commit `.env` files.
