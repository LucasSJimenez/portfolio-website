# Design Document

## Overview

The Website is a monorepo hosted on the Owner's GitHub account. It has three top-level parts:

- `frontend/`: a Next.js (App Router, TypeScript) application that renders the pages.
- `backend/`: a FastAPI application on Python 3.15 that serves the Project_API and Contact_API.
- `content/`: Project_Content_Files (Markdown with YAML front matter) and the About page content.

### Key decisions

| Decision | Choice | Reason |
|---|---|---|
| Frontend framework | Next.js with server-rendered pages and incremental revalidation | Per-page metadata, Open Graph tags, sitemap and robots support (Req 10) without extra tooling. |
| Backend framework | FastAPI with Pydantic | Matches the data science and ML audience, gives typed validation and JSON responses (Req 3, 4, 8). |
| Python version | Python 3.15, the newest stable release, pinned in `backend/.python-version` and the CI workflow | Owner preference for the newest release. One pin location per tool keeps upgrades to a one-line change. The hosting runtime and every backend dependency must support 3.15; this is checked in the first implementation task. |
| Content format | Markdown files with YAML front matter in `content/projects/` | Owner adds a project by committing one file (Req 3). The write-up lives next to its metadata. |
| Content storage | Files in the Repository, loaded into memory at backend startup | No database to run or secure. Content changes ship through the normal deploy (Req 12). |
| Contact delivery | SMTP through environment-configured credentials, behind a `Mailer` interface | Swappable provider, mockable in tests (Req 8.9). |
| Rate limiting | In-memory sliding window per client address, taken from `X-Forwarded-For` on Vercel | Low traffic personal site. Counts are per function instance on Vercel, so the limit is approximate (Req 8.7). |
| Hosting | One Vercel project with two Vercel Services, `backend` (FastAPI) and `frontend` (Next.js), defined in the root `vercel.json` | One domain and one deployment for both parts. HTTPS, custom domains, and the last good deploy stays live on failure (Req 12). |
| Service routing | `/api/*` goes to `backend`, all other paths go to `frontend`. The `frontend` service has a service binding that injects `BACKEND_URL` | The browser calls `/api` on the same origin, so no CORS. Server code calls the backend privately through the binding. |
| Backend content | `backend/build.py` copies `content/projects/` into `backend/content/projects/` at build time | Vercel bundles only the service root into the backend function. |
| CI/CD | GitHub Actions for checks. Vercel deploys on push to `main`. Branch protection requires green CI before merging | Lives in the same Repository (Req 11, 12.1). |
| Tests | Vitest, React Testing Library, fast-check, Playwright, axe-core, Lighthouse CI (frontend). pytest and Hypothesis (backend). | One fitting tool per layer. |

## Architecture

```mermaid
flowchart LR
  V[Visitor browser] -->|HTTPS| FE[Next.js Frontend]
  FE -->|JSON over HTTPS| BE[FastAPI Backend]
  BE --> L[Content Loader]
  L --> C[(content/ files)]
  BE --> M[Mailer]
  M --> SMTP[SMTP provider]
  GH[GitHub Repository] -->|push / PR| CI[GitHub Actions CI_Pipeline]
  CI -->|green CI required to merge| GH
  GH -->|push to main| D[Vercel project deploy]
  D --> FE
  D --> BE
```

Both parts run in one Vercel project. Vercel routes `/api/*` to the backend service and all other paths to the frontend service. The browser calls `/api` on the same origin. The frontend's server code reaches the backend through a private service binding (`BACKEND_URL`).

Request flow:

1. Server-rendered pages (Home, Project detail) fetch from the Project_API on the server and revalidate every 5 minutes.
2. The Projects page is a client component. It fetches the full list once, shows loading and error states, and filters in the browser with the same filter rules the API uses.
3. The Contact page posts JSON to the Contact_API directly from the browser, on the same origin.

### Repository layout

```text
/
  frontend/            Next.js app, tests, Lighthouse config
  backend/             FastAPI app, tests, .python-version (3.15)
  content/
    projects/*.md      One file per Project
    about.md           About page content
    resume.pdf         Optional
  .github/workflows/   ci.yml
  vercel.json          Vercel Services config
  .env.example
  .gitignore
  README.md
```

## Components and Interfaces

### Backend

| Component | Responsibility | Requirements |
|---|---|---|
| `content_loader` | Parses each Project_Content_File, validates it, reports errors, drops invalid and duplicate entries. | 3.1 to 3.5 |
| `project_store` | Holds valid Projects. Provides `list(category, tags)` and `get(id)`. | 4.1 to 4.5 |
| `contact_validator` | Validates a Contact_Message and returns per-field errors. | 8.2, 8.3, 8.8 |
| `rate_limiter` | Sliding-window limiter keyed by client address with an injectable clock. | 8.7 |
| `mailer` | `send(message) -> None`, raises `DeliveryError`. SMTP implementation and a fake for tests. Escapes visitor input in the body. | 8.4, 8.6, 8.9, 13.2 |
| `settings` | Reads SMTP credentials, allowed origin, and recipient address from environment variables. | 8.9, 13.1 |
| `middleware` | CORS allowlist, security headers, generic error handler. | 13.1, 13.4, 13.5 |

HTTP interface (all responses are JSON, Req 4.6):

| Method and path | Success | Errors |
|---|---|---|
| `GET /api/projects?category=&tag=&tag=` | 200, array of `ProjectSummary`, newest first | 422 for an unknown category value |
| `GET /api/projects/{id}` | 200, `ProjectDetail` | 404 `{"detail": "Project not found"}` |
| `POST /api/contact` | 202 `{"status": "sent"}` | 422 `{"errors": {"email": "..."}}`, 429 with `Retry-After`, 502 `{"detail": "Delivery failed"}` |
| `GET /api/health` | 200 | none |

Headers sent on every response: `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`. Unhandled exceptions return 500 `{"detail": "Internal error"}` with no stack trace.

### Frontend

| Component | Responsibility | Requirements |
|---|---|---|
| `app/page.tsx` | Home: intro and featured Projects. | 2.1 to 2.4 |
| `app/projects/page.tsx` and `ProjectBrowser` | Fetch, loading, error with retry, category and tag filter, empty state. | 5.1 to 5.6 |
| `app/projects/[id]/page.tsx` | Detail page, links, images, rendered write-up, `notFound()` for unknown ids, Open Graph metadata. | 6.1 to 6.7, 10.2 |
| `app/about/page.tsx` | Reads `content/about.md` at build time, optional resume link. | 7.1 to 7.3 |
| `app/contact/page.tsx` and `ContactForm` | Form, field-level errors, success and failure states. | 8.1, 8.3, 8.5, 8.6 |
| `NavBar`, `ThemeToggle` | Persistent navigation, light and dark themes, default from `prefers-color-scheme`. | 2.3, 9.5, 9.6 |
| `filterProjects(projects, category, tags)` | Pure function, same rules as the backend filter. | 5.2, 5.3 |
| `Markdown` | Renders Markdown through a sanitizer (`rehype-sanitize`). | 6.5, 13.3 |
| `app/sitemap.ts`, `app/robots.ts` | Generated sitemap and robots file. | 10.3 |
| `api.ts` | Typed client for the Project_API and Contact_API. Server code uses the `BACKEND_URL` binding, the browser uses same-origin `/api`, and `NEXT_PUBLIC_API_BASE_URL` overrides both for local development and CI. | 4, 8 |

### Content file format

```markdown
---
id: churn-prediction
title: Customer Churn Prediction
summary: Gradient boosted model with SHAP explanations.
category: Machine Learning      # Data Science | Machine Learning | AI Engineering
tags: [python, xgboost, shap]
date: 2026-03-14
featured: true
repo_url: https://github.com/<owner>/churn-prediction
demo_url: https://example.com/demo
thumbnail: /images/churn.png
images:
  - { src: /images/churn-1.png, alt: ROC curve for the final model }
---
Long-form Markdown write-up.
```

### CI/CD

- `ci.yml` runs on push and pull request: set up Python 3.15 and Node, install, lint, type-check, test, build frontend and backend, and run `python -m app.validate_content`, which fails on any invalid or duplicate Project_Content_File (Req 11.1, 11.3). A separate job runs Playwright, axe, and Lighthouse CI against the built site.
- Vercel deploys the project, both services together, when a commit lands on `main`. Branch protection on `main` requires the CI checks to pass before merging, so only green commits reach `main` (Req 12.1). Vercel keeps the previous production deployment live when a build fails (Req 12.4).

## Data Models

```python
class Category(StrEnum):
    DATA_SCIENCE = "Data Science"
    MACHINE_LEARNING = "Machine Learning"
    AI_ENGINEERING = "AI Engineering"

class ProjectImage(BaseModel):
    src: str
    alt: str                      # required, non-empty

class ProjectSummary(BaseModel):
    id: str                       # slug: ^[a-z0-9]+(-[a-z0-9]+)*$
    title: str                    # non-empty
    summary: str                  # non-empty
    category: Category
    tags: list[str]               # lowercase, unique
    date: date
    featured: bool = False
    thumbnail: str | None = None

class ProjectDetail(ProjectSummary):
    repo_url: HttpUrl | None = None
    demo_url: HttpUrl | None = None
    images: list[ProjectImage] = []
    body: str                     # Markdown write-up

class ContactMessage(BaseModel):
    name: str                     # non-empty after trimming
    email: str                    # well-formed address
    message: str                  # non-empty after trimming, at most 5000 characters

class LoadReport(BaseModel):
    projects: list[ProjectDetail]
    errors: list[LoadError]       # file name, field (or "id"), reason
```

Tag filter semantics: a Project matches when its tag set contains every requested tag. Category filter: exact match. When both are supplied, both must hold.

## Error Handling

| Situation | Handling |
|---|---|
| Invalid front matter or missing field | Loader records `LoadError(file, field, reason)`, skips the file, logs a warning. The CI content check fails on any error. |
| Duplicate id | First file in alphabetical order wins. Later file is recorded as an error and skipped. |
| Unknown project id | API returns 404. Frontend calls `notFound()` and shows a page linking to Projects. |
| Project_API request fails in browser | `ProjectBrowser` shows an error message and a retry button. |
| Invalid contact input | API returns 422 with a field-to-message map. The form shows each message beside its field. |
| Rate limit exceeded | API returns 429 with `Retry-After`. The form shows a "try again later" message. |
| SMTP failure | `Mailer` raises `DeliveryError`. API returns 502. The form keeps entered values and shows an error. |
| Any other exception | Global handler logs details server-side and returns a generic 500. |
| Missing environment variable | Backend fails at startup with the variable name, never at request time. |
| Dependency lacks Python 3.15 support | Found during initial setup. Replace the dependency or report it to the Owner before falling back to an older Python version. |

## Testing Strategy

Property-based tests use Hypothesis (backend) and fast-check (frontend) with at least 100 iterations each. Every property below has exactly one property test, tagged `Feature: portfolio-website, Property N`.

| Area | Approach |
|---|---|
| Content loader, store, filters, validator, limiter, escaping, Markdown sanitization | Property-based tests (Properties 1 to 9). |
| Page rendering, loading, error, empty and success states, theme, links | Example tests with React Testing Library and mocked API. |
| API contract, CORS, security headers, generic 500, mail delivery with fake mailer | Example tests with FastAPI `TestClient`. |
| Responsive layout, keyboard focus, contrast, alt text | Playwright with axe-core at 320, 768, and 1920 pixel widths, in both themes. |
| Performance and SEO metadata | Lighthouse CI on the Home page (mobile profile, score of at least 90). Example tests for titles, descriptions, Open Graph tags, sitemap and robots output. |
| Repository, README, .gitignore, `.env.example`, workflow files | Smoke tests: a script checks that required files and keys exist and that every field in `settings` appears in `.env.example`. |
| Deployment, HTTPS, custom domain, CI failure marking | Verified manually on first deploy. These are platform behavior. |

## Correctness Properties

*A property is a characteristic that should hold across all valid executions. Properties link the requirements to automated checks.*

### Property 1: Project content round trip

*For any* valid Project (including any combination of optional fields), serializing it to a Project_Content_File and loading it again SHALL produce a Project equal to the original.

**Validates: Requirements 3.1, 3.2, 3.3**

### Property 2: Invalid content files are excluded and reported

*For any* directory of Project_Content_Files in which some files have a missing required field or an invalid value, the loader SHALL return exactly the valid Projects, and SHALL report one error for each invalid file naming that file and the offending field.

**Validates: Requirements 3.4**

### Property 3: Duplicate identifiers keep only the first file

*For any* set of Project_Content_Files in which some share an identifier, the loaded Projects SHALL contain each identifier at most once, SHALL keep the alphabetically first file for it, and SHALL report each later file as a duplicate.

**Validates: Requirements 3.5**

### Property 4: Project list order and lookup

*For any* set of loaded Projects, the list operation SHALL return every Project exactly once ordered by date with the newest first, and the get operation for each returned identifier SHALL return the Project with that identifier.

**Validates: Requirements 4.1, 4.2**

### Property 5: Filter correctness

*For any* set of Projects, optional category, and set of tags, the filter result SHALL contain a Project if and only if it matches the category (when supplied) and carries every supplied tag. This holds for both the backend filter and the frontend `filterProjects` function.

**Validates: Requirements 4.4, 4.5, 5.2, 5.3**

### Property 6: Contact validation accepts exactly the valid messages

*For any* name, email, and message strings, the validator SHALL accept the Contact_Message if and only if the trimmed name is non-empty, the email is well-formed, and the trimmed message is non-empty with at most 5000 characters. When it rejects, the reported error fields SHALL be exactly the invalid fields.

**Validates: Requirements 8.2, 8.3, 8.8**

### Property 7: Rate limiter never exceeds the window quota

*For any* sequence of timestamped requests from one client address, the number of accepted requests inside any 10 minute window SHALL be at most 5, and a request SHALL be rejected only when 5 requests were already accepted in the preceding 10 minutes.

**Validates: Requirements 8.7**

### Property 8: Delivered message bodies escape visitor input

*For any* name, email, and message strings, the HTML body built by the mailer SHALL contain none of the characters `<`, `>`, or unescaped `&` that came from the visitor input.

**Validates: Requirements 13.2**

### Property 9: Sanitized Markdown contains no executable content

*For any* Markdown text, including text with script tags, inline event handler attributes, and `javascript:` URLs, the sanitized rendered HTML SHALL contain no `<script>` element, no `on*` attribute, and no `javascript:` URL.

**Validates: Requirements 13.3**
