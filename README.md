# Portfolio Website

## Overview
A personal portfolio site showcasing data science, machine learning, and AI engineering projects. A frontend serves the pages, and a backend serves project data from content files and accepts contact messages.

## Folder layout
- `frontend/` - browser UI
- `backend/` - Project API and Contact API
- `content/projects/` - one content file per project
- `content/about.md` and `content/resume.pdf` - About page content and optional resume
- `scripts/` - repository checks (`check_repo.py`)
- `.github/workflows/` - CI pipeline

## Install
Backend (Python 3.15, see `backend/.python-version`), from `backend/`:
```
uv venv --python 3.15 .venv
uv pip install --python .venv\Scripts\python.exe -e . --group dev
```
Frontend (Node.js LTS), from `frontend/`: `npm ci`. On a machine that intercepts TLS (a corporate proxy or antivirus), npm may fail with certificate errors. Set `NODE_OPTIONS=--use-system-ca` (PowerShell: `$env:NODE_OPTIONS="--use-system-ca"`) before running npm.

## Run
Backend, from `backend/`: `.venv\Scripts\python.exe -m uvicorn app.main:app --reload` (health check at `GET /api/health`). The app reads its settings from environment variables at startup and exits if any are missing: `ALLOWED_ORIGIN` (the frontend origin allowed by CORS) and `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `CONTACT_RECIPIENT`. See `.env.example` for values. Uvicorn does not load `.env` on its own, so export them in the shell first (or pass `--env-file ../.env`).

Frontend, from `frontend/`: `npm run dev` serves http://localhost:3000. It needs `NEXT_PUBLIC_API_BASE_URL` (for example `http://localhost:8000`) in the environment or in `frontend/.env.local`.

## Test
Backend, from `backend/`: `.venv\Scripts\python.exe -m pytest`, `-m ruff check .`, `-m mypy --strict app`.

Frontend, from `frontend/`: `npm run lint`, `npm run typecheck`, `npm test`. End-to-end, accessibility and layout tests: `npm run e2e` (Playwright starts the frontend and the backend; set `E2E_BACKEND_COMMAND` to override the backend start command).

Repository check, from the repo root: `python scripts/check_repo.py`. It verifies the README sections, the `.gitignore` entries, and that every environment variable the backend and frontend read is listed in `.env.example`. CI runs it on every push.

## Build
- Frontend, from `frontend/`: `npm run build` (Next.js reads `../content` at build time).
- Backend: there is no bundle. CI byte-compiles it with `python -m compileall -q app`.

## Content authoring
Content lives in `content/` and is read by the backend (projects) and the frontend build (About page).

### Projects
Add one Markdown file per project in `content/projects/`. The front matter is YAML, and the body is the Markdown write-up.

| Field | Required | Rule |
| --- | --- | --- |
| `id` | yes | Slug: lowercase letters and digits separated by single hyphens, for example `churn-model`. Must be unique. It becomes the URL `/projects/<id>`. |
| `title` | yes | Not blank. |
| `summary` | yes | Not blank. |
| `category` | yes | Exactly one of `Data Science`, `Machine Learning`, `AI Engineering`. |
| `tags` | yes | List of unique, non-empty, lowercase strings. |
| `date` | yes | `YYYY-MM-DD`. Projects are listed newest first. |
| `featured` | no | `true` shows the project on the Home page. Default `false`. |
| `thumbnail` | no | Image path or URL for the project card. |
| `repo_url`, `demo_url` | no | Valid URLs. |
| `images` | no | List of `{ src, alt }`. `alt` text is required and must not be blank. |

Invalid files are skipped and reported. If two files use the same `id`, the first one alphabetically is kept. Validate before committing, from `backend/`:
```
.venv\Scripts\python.exe -m app.validate_content
```
It prints each problem with the file name and field, and exits non-zero if there are any. CI runs the same command. Set `CONTENT_DIR` to read projects from another directory.

### About page
Edit `content/about.md`. Front matter fields: `name`, `headline` and `intro` (required), `skills` (list of strings), `links` (list of `{ label, url }`), and `resume` (optional path). The Markdown body is the biography. The shipped file contains placeholder text marked "Replace".

### Resume
Put your resume at `content/resume.pdf`. The About page shows a download link only when this file exists.

## Environment variables
Copy `.env.example` to `.env` for local use. Never commit `.env` files. Backend variables are read at startup, and the app exits naming any required variable that is missing.

| Variable | Used by | Required | Purpose |
| --- | --- | --- | --- |
| `ALLOWED_ORIGIN` | Backend | Yes | Frontend origin allowed by CORS. |
| `SMTP_HOST` | Backend | Yes | SMTP server for contact messages. |
| `SMTP_PORT` | Backend | Yes | SMTP port, 1 to 65535. |
| `SMTP_USERNAME` | Backend | Yes | SMTP login. |
| `SMTP_PASSWORD` | Backend | Yes | SMTP password. Keep secret. |
| `CONTACT_RECIPIENT` | Backend | Yes | Address that receives contact messages. |
| `CONTENT_DIR` | Backend | No | Project content directory. Default `content/projects`. |
| `NEXT_PUBLIC_API_BASE_URL` | Frontend | Yes | Backend base URL. |
| `NEXT_PUBLIC_SITE_URL` | Frontend | Yes in production | Public site URL for metadata, sitemap and robots. |
| `E2E_BACKEND_COMMAND` | Frontend e2e | No | Overrides the backend start command in Playwright. |

## Deployment
The frontend runs on Vercel and the backend on Render. Vercel deploys the frontend from Git pushes to `main`. Render's automatic Git deploys are off. `.github/workflows/deploy.yml` runs after the `CI` workflow succeeds on a push to `main` and calls the Render deploy hook, so the backend only ships after a green CI run.

### GitHub secrets
Repository Settings > Secrets and variables > Actions:
- `RENDER_DEPLOY_HOOK_URL`: Render service > Settings > Deploy Hook.

The deploy job fails with a clear message if the secret is missing, and the secret value is never printed.

To make Vercel also wait for CI, enable the GitHub Checks option under Vercel project > Settings > Git, or turn on branch protection that requires the CI checks before merging into `main`.

### Backend on Render
1. In Render, choose New > Blueprint and select this repository. `render.yaml` defines the service: Python `3.15.3` (via `PYTHON_VERSION`), build `uv sync --no-dev`, start `uvicorn app.main:app`, health check `/api/health`, and `autoDeployTrigger: 'off'`. The service runs from the repo root (no root directory) so the backend can read `content/projects`.
2. Fill in the prompted environment variables: `ALLOWED_ORIGIN` (the public frontend origin, for example `https://www.example.com`), `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `CONTACT_RECIPIENT`.
3. Create the deploy hook and store it as `RENDER_DEPLOY_HOOK_URL`.

### Frontend on Vercel
1. Import the repository and set the project Root Directory to `frontend/`. Enable "Include source files outside of the Root Directory" so the build can read `../content`.
2. `frontend/vercel.json` only declares the Next.js framework. Leave Vercel's Git integration on so pushes to `main` deploy.
3. Set environment variables: `NEXT_PUBLIC_API_BASE_URL` (the Render backend URL or its custom domain) and `NEXT_PUBLIC_SITE_URL` (the public site URL).

### Custom domain
- Vercel: project > Settings > Domains, add the domain, then create the DNS record Vercel shows (A record for an apex domain, CNAME for a subdomain such as `www`).
- Render: service > Settings > Custom Domains, add for example `api.example.com`, and create the CNAME record Render shows.
- After the domains work, update `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_BASE_URL` and `ALLOWED_ORIGIN` to the new URLs and redeploy.

### HTTPS and failed deploys
Both providers issue and renew TLS certificates automatically for their default and custom domains. If a build or health check fails, the provider keeps the previous version live. A failed Render hook call fails the deploy workflow run, and each provider's dashboard shows its build log.

The first deploy needs a manual check: Render's docs do not list Python 3.15 yet, so confirm the build uses it.

## Backend Python 3.15 check (task 1.2)
Verified on 2026-12-20 with CPython 3.15.3 (installed via uv) on Windows:
- Installed and imported without errors: fastapi 0.168.3, uvicorn 0.58.0, pydantic 2.14.4, python-frontmatter 1.3.0, PyYAML 6.0.5, pytest 9.2.0, hypothesis 6.177.1, httpx 0.29.0, ruff 0.17.8, mypy 2.5.0.
- `pytest` (health endpoint test), `ruff check`, and `mypy --strict app` pass on 3.15.3.
- Render: [its Python version docs](https://render.com/docs/python-version) say the default is 3.14.10 and that any released version from 3.7.3 can be set with `PYTHON_VERSION` or a `.python-version` file (patch may be omitted in the file). They do not list 3.15 explicitly, so 3.15 is expected to work but is not confirmed until a deploy. Render reads `.python-version` from the repo root. Because ours is in `backend/`, set the service root directory to `backend` or set `PYTHON_VERSION=3.15.x` on the service. If the deploy rejects 3.15, report to the Owner before falling back (Docker with 3.15 is the documented alternative).

## Configuration
Copy `.env.example` to `.env` and fill in values. Never commit `.env` files.
