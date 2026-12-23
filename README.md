# Portfolio Website

## Overview
A personal portfolio site showcasing data science, machine learning, and AI engineering projects. A frontend serves the pages, and a backend serves project data from content files and accepts contact messages.

## Folder layout
- `frontend/` - browser UI
- `backend/` - Project API and Contact API
- `content/projects/` - one content file per project
- `content/about.md` and `content/resume.pdf` - About page content and optional resume
- `vercel.json` - Vercel Services config: the `backend` and `frontend` services, routing, and the binding between them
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

Frontend, from `frontend/`: `npm run dev` serves http://localhost:3000. It needs `NEXT_PUBLIC_API_BASE_URL` (for example `http://localhost:8000`) in the environment or in `frontend/.env.local`. To run both services the way Vercel does, use `vercel dev` from the repository root instead.

## Test
Backend, from `backend/`: `.venv\Scripts\python.exe -m pytest`, `-m ruff check .`, `-m mypy --strict app`.

Frontend, from `frontend/`: `npm run lint`, `npm run typecheck`, `npm test`. End-to-end, accessibility and layout tests: `npm run e2e` (Playwright starts the frontend and the backend; set `E2E_BACKEND_COMMAND` to override the backend start command).

Repository check, from the repo root: `python scripts/check_repo.py`. It verifies the README sections, the `.gitignore` entries, and that every environment variable the backend and frontend read is listed in `.env.example`. CI runs it on every push.

## Build
- Frontend, from `frontend/`: `npm run build` (Next.js reads `../content` at build time).
- Backend: there is no bundle. CI byte-compiles it with `python -m compileall -q app`. On Vercel, `python build.py` from `backend/` copies the project content into the service (see Deployment).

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
| `ALLOWED_ORIGIN` | Backend | Yes | Public site origin allowed by CORS. Required at startup even when the site and API share an origin. |
| `SMTP_HOST` | Backend | Yes | SMTP server for contact messages. |
| `SMTP_PORT` | Backend | Yes | SMTP port, 1 to 65535. |
| `SMTP_USERNAME` | Backend | Yes | SMTP login. |
| `SMTP_PASSWORD` | Backend | Yes | SMTP password. Keep secret. |
| `CONTACT_RECIPIENT` | Backend | Yes | Address that receives contact messages. |
| `CONTENT_DIR` | Backend | No | Project content directory. Default: `backend/content/projects` if it exists (made by `backend/build.py`), else `content/projects`. |
| `NEXT_PUBLIC_API_BASE_URL` | Frontend | Local and CI only | Backend base URL for local development, for example `http://localhost:8000`. Leave unset on Vercel. |
| `NEXT_PUBLIC_SITE_URL` | Frontend | Yes in production | Public site URL for metadata, sitemap and robots. |
| `BACKEND_URL` | Frontend server | Set by Vercel | Private backend URL from the service binding in `vercel.json`. Do not set it yourself. |
| `VERCEL` | Backend | Set by Vercel | When set, the backend rate limits by the `X-Forwarded-For` address. |
| `E2E_BACKEND_COMMAND` | Frontend e2e | No | Overrides the backend start command in Playwright. |

## Deployment
The whole site deploys to one Vercel project that uses [Vercel Services](https://vercel.com/docs/services). The root `vercel.json` defines two services:

| Service | Directory | Framework | Public |
| --- | --- | --- | --- |
| `backend` | `backend/` | FastAPI (Python 3.15, `app.main:app`) | Yes, at `/api/*` |
| `frontend` | `frontend/` | Next.js | Yes, at every other path |

Vercel routes `/api/*` to `backend` and everything else to `frontend`, all on one domain. Because the browser calls `/api` on the same origin, the frontend needs no backend URL and CORS is not involved. The `frontend` service also has a service binding that gives its server code a private `BACKEND_URL`, which the Home page, project pages and sitemap use to call the backend without going through the public URL.

Vercel deploys on every push to `main` and creates preview deployments for other branches and pull requests. To keep broken code off the live site, turn on branch protection for `main` that requires the CI checks before merging.

### Set up the Vercel project
1. In Vercel, choose Add New > Project and import this repository. Keep the Root Directory as the repository root, because `vercel.json` is there.
2. If Vercel does not offer Services for the project, switch the Application Preset to the Services option. Services are in beta.
3. Add these environment variables (Project > Settings > Environment Variables) for Production, and for Preview if you want preview deployments to send mail:
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `CONTACT_RECIPIENT`: your mail provider and the address that receives messages.
   - `ALLOWED_ORIGIN`: the public site URL with no trailing slash, for example `https://your-site.vercel.app`. The backend refuses to start without it.
   - `NEXT_PUBLIC_SITE_URL`: the same public site URL. It is used for page metadata, the sitemap and robots.txt.
4. Do not set `NEXT_PUBLIC_API_BASE_URL` or `BACKEND_URL`. Vercel injects `BACKEND_URL` from the binding.
5. Deploy, then open `/api/health` and `/api/projects` on the deployment URL to confirm the backend is up and has your projects.

### How content reaches the backend
Vercel bundles only the `backend/` directory into the backend function, but projects live in `content/projects/`. The build step `python build.py` (declared in `backend/pyproject.toml` under `[tool.vercel.scripts]`) copies them to `backend/content/projects/`, which the backend reads first. The copy is git-ignored. `[tool.vercel.scripts] build` is the build hook Vercel runs for a Python service after installing dependencies and before deploying it, from the service root (`backend/`), so no `buildCommand` is needed in `vercel.json`. Vercel's own Python and Next.js Services template uses the same hook. A `buildCommand` set in `vercel.json` would take precedence over it. The build fails if `content/projects/` is missing. If `/api/projects` returns an empty list after a deploy, check the backend build log for the "Copied N project file(s)" line.

### Local development with Vercel
`vercel dev` from the repository root runs both services together and sets `BACKEND_URL`. It does not run the Python build hook, so the backend then reads `content/projects/` at the repository root directly. You can also run the two servers separately as described under Run.

### Limits to know
- **Contact rate limit:** the limiter keeps its counts in memory, so each backend function instance counts separately. The limit of 5 messages in 10 minutes per visitor is therefore approximate. A shared store such as Redis would make it exact.
- **Visitor address:** on Vercel the backend rate limits by the `X-Forwarded-For` address that Vercel sets, because the socket address is Vercel's proxy.

### Custom domain
Project > Settings > Domains, add the domain, then create the DNS record Vercel shows (A record for an apex domain, CNAME for a subdomain such as `www`). Then update `NEXT_PUBLIC_SITE_URL` and `ALLOWED_ORIGIN` to the new URL and redeploy.

### HTTPS and failed deploys
Vercel issues and renews TLS certificates for the default and custom domains. If a build fails, Vercel keeps serving the previous production deployment. The deployment's build log shows the error for each service.

## Backend Python 3.15 check (task 1.2)
Verified on 2026-12-20 with CPython 3.15.3 (installed via uv) on Windows:
- Installed and imported without errors: fastapi 0.168.3, uvicorn 0.58.0, pydantic 2.14.4, python-frontmatter 1.3.0, PyYAML 6.0.5, pytest 9.2.0, hypothesis 6.177.1, httpx 0.29.0, ruff 0.17.8, mypy 2.5.0.
- `pytest` (health endpoint test), `ruff check`, and `mypy --strict app` pass on 3.15.3.
- Vercel's [Python version docs](https://vercel.com/docs/functions/runtimes/python/python-version) list 3.12, 3.13, 3.14 and 3.15 as supported. The backend selects 3.15 through `backend/.python-version` and `requires-python` in `backend/pyproject.toml`.

## Configuration
Copy `.env.example` to `.env` and fill in values. Never commit `.env` files.
