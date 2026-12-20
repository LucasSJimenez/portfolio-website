# Implementation Plan: Portfolio Website

## Overview

Build the monorepo in this order: GitHub repository and scaffolding, backend content loading and Project_API, Contact_API and security, frontend pages, sample content, then CI/CD and deployment. The backend uses Python 3.15 with FastAPI. The frontend uses Next.js with TypeScript. Tasks marked `*` are optional tests.

## Tasks

- [x] 1. Repository and project scaffolding
  - [x] 1.1 Create the GitHub repository and monorepo skeleton
    - Run `git init` in the workspace root and create `frontend/`, `backend/`, `content/projects/`, and `.github/workflows/`
    - Add `.gitignore` covering `.env*` (except `.env.example`), `node_modules/`, `.next/`, `__pycache__/`, `.venv/`, and coverage output
    - Add `.env.example` with placeholder entries for `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `CONTACT_RECIPIENT`, `ALLOWED_ORIGIN`, and `NEXT_PUBLIC_API_BASE_URL`
    - Add a README skeleton with sections for overview, folder layout, install, run, test, build, and deployment
    - Create the remote under the Owner's GitHub account with `gh repo create`, set it as `origin`, and push the initial commit to `main`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

  - [x] 1.2 Scaffold the backend on Python 3.15
    - Create `backend/.python-version` containing `3.15` and a `pyproject.toml` with FastAPI, Pydantic, python-frontmatter, PyYAML, pytest, Hypothesis, ruff, and mypy
    - Confirm that each dependency installs and imports on Python 3.15 and that Render offers a 3.15 runtime. Record the result in the README. If something fails, replace the dependency or stop and report to the Owner before using an older Python
    - Create `backend/app/main.py` with a FastAPI app and `GET /api/health`
    - _Requirements: 1.2_

  - [x] 1.3 Scaffold the frontend
    - Create a Next.js App Router project with TypeScript and ESLint in `frontend/`
    - Add Vitest, React Testing Library, fast-check, Playwright, @axe-core/playwright, and Lighthouse CI as dev dependencies
    - Add npm scripts for `lint`, `typecheck`, `test`, `build`, and `e2e`
    - _Requirements: 1.2_

- [x] 2. Backend content loading
  - [x] 2.1 Implement the data models
    - Create `backend/app/models.py` with `Category`, `ProjectImage`, `ProjectSummary`, `ProjectDetail`, `ContactMessage`, `LoadError`, and `LoadReport` as specified in the design
    - Enforce the slug pattern for `id`, non-empty title and summary, lowercase unique tags, and non-empty image alt text
    - _Requirements: 3.2, 3.3_

  - [x] 2.2 Implement the content loader
    - Create `backend/app/content_loader.py` with `load_projects(directory) -> LoadReport`
    - Read files in alphabetical order, parse front matter and body, and validate with the models
    - Record a `LoadError` with file name and field for each invalid file and skip it
    - Keep the first file for each identifier and record later duplicates as errors
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

  - [ ]* 2.3 Write property test for project content round trip
    - **Property 1: Project content round trip**
    - Hypothesis strategy generates valid Projects with any mix of optional fields, serializes to front matter, and reloads
    - **Validates: Requirements 3.1, 3.2, 3.3**

  - [ ]* 2.4 Write property test for invalid content exclusion
    - **Property 2: Invalid content files are excluded and reported**
    - Generate directories mixing valid files and files with one removed or corrupted required field
    - **Validates: Requirements 3.4**

  - [ ]* 2.5 Write property test for duplicate identifiers
    - **Property 3: Duplicate identifiers keep only the first file**
    - **Validates: Requirements 3.5**

  - [x] 2.6 Add the content validation command
    - Create `backend/app/validate_content.py` runnable as `python -m app.validate_content`, which prints every `LoadError` and exits non-zero when any exist
    - _Requirements: 3.4, 3.5, 11.3_

- [x] 3. Project_API
  - [x] 3.1 Implement the project store
    - Create `backend/app/project_store.py` with `list(category, tags)` sorted newest first, `get(id)` returning `None` when missing, and the shared filter rule (exact category, all tags required)
    - Load the store once at application startup from `content/projects/`
    - _Requirements: 4.1, 4.2, 4.4, 4.5_

  - [ ]* 3.2 Write property test for list order and lookup
    - **Property 4: Project list order and lookup**
    - **Validates: Requirements 4.1, 4.2**

  - [x] 3.3 Implement the project routes
    - Add `GET /api/projects` with `category` and repeated `tag` query parameters, returning `ProjectSummary` items
    - Add `GET /api/projects/{id}` returning `ProjectDetail` or 404 `{"detail": "Project not found"}`
    - Return 422 for an unknown category value
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [ ]* 3.4 Write example tests for the project routes
    - Use `TestClient` to check JSON content type, the 404 response for an unknown id, and the 422 response for an unknown category
    - _Requirements: 4.3, 4.6_

- [x] 4. Checkpoint: Project_API complete
  - Ensure all backend tests pass, ask the user if questions arise.

- [x] 5. Contact_API
  - [x] 5.1 Implement the contact validator
    - Create `backend/app/contact_validator.py` returning a field-to-error map for empty trimmed name, malformed email, and empty or over-5000-character message
    - _Requirements: 8.2, 8.3, 8.8_

  - [ ]* 5.2 Write property test for contact validation
    - **Property 6: Contact validation accepts exactly the valid messages**
    - Include boundary lengths 4999, 5000, and 5001 and whitespace-only strings in the generators
    - **Validates: Requirements 8.2, 8.3, 8.8**

  - [x] 5.3 Implement the rate limiter
    - Create `backend/app/rate_limiter.py` with a per-address sliding window of 5 requests per 10 minutes, an injectable clock, and a method that returns seconds until the next allowed request
    - _Requirements: 8.7_

  - [ ]* 5.4 Write property test for the rate limiter
    - **Property 7: Rate limiter never exceeds the window quota**
    - Generate sorted timestamp sequences and drive the limiter with a fake clock
    - **Validates: Requirements 8.7**

  - [x] 5.5 Implement settings and the mailer
    - Create `backend/app/settings.py` that reads SMTP credentials, recipient, and allowed origin from environment variables and fails at startup naming any missing variable
    - Create `backend/app/mailer.py` with a `Mailer` protocol, an SMTP implementation, a fake for tests, and `DeliveryError`. Build the message body with HTML-escaped visitor input
    - _Requirements: 8.4, 8.9, 13.2_

  - [ ]* 5.6 Write property test for message escaping
    - **Property 8: Delivered message bodies escape visitor input**
    - **Validates: Requirements 13.2**

  - [x] 5.7 Implement the contact route
    - Add `POST /api/contact`: apply the rate limiter (429 with `Retry-After`), validate (422 with field errors), send through the mailer (202 on success, 502 on `DeliveryError`)
    - _Requirements: 8.2, 8.3, 8.4, 8.6, 8.7_

  - [ ]* 5.8 Write example tests for the contact route
    - With the fake mailer, check one delivery on valid input, 422 field errors, 502 on delivery failure, and 429 on the sixth request inside 10 minutes
    - _Requirements: 8.3, 8.4, 8.6, 8.7_

- [x] 6. Backend security
  - [x] 6.1 Add security middleware
    - Configure CORS to allow only `ALLOWED_ORIGIN`
    - Add `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, and `Strict-Transport-Security` to every response
    - Add a global exception handler that logs the error and returns 500 `{"detail": "Internal error"}`
    - _Requirements: 13.1, 13.4, 13.5_

  - [ ]* 6.2 Write example tests for security middleware
    - Check that a disallowed origin gets no `Access-Control-Allow-Origin` header, that all three security headers are present, and that a forced exception returns the generic 500 body with no stack trace
    - _Requirements: 13.1, 13.4, 13.5_

- [x] 7. Checkpoint: backend complete
  - Ensure all backend tests, ruff, and mypy pass, ask the user if questions arise.

- [x] 8. Frontend foundation
  - [x] 8.1 Implement the API client and types
    - Create `frontend/src/lib/types.ts` mirroring the backend models and `frontend/src/lib/api.ts` with `getProjects`, `getProject`, and `sendContact`, using `NEXT_PUBLIC_API_BASE_URL`
    - Map 404, 422, 429, and 502 responses to typed results
    - _Requirements: 4.1, 4.2, 4.3, 8.3, 8.6_

  - [x] 8.2 Implement the layout, navigation, and themes
    - Create the root layout with `NavBar` linking Home, Projects, About, and Contact
    - Add `ThemeToggle` with light and dark themes, defaulting to `prefers-color-scheme` and storing the Visitor's choice in `localStorage`
    - Use theme colors with at least 4.5:1 contrast, a visible focus style, and a responsive layout from 320 to 1920 pixels
    - _Requirements: 2.3, 9.1, 9.2, 9.4, 9.5, 9.6_

  - [x] 8.3 Implement the Markdown component
    - Create `Markdown` using `react-markdown` with `remark-gfm`, `rehype-sanitize`, and syntax highlighting for code blocks
    - Render images with alt text and `loading="lazy"`
    - _Requirements: 6.5, 9.3, 10.4, 13.3_

  - [ ]* 8.4 Write property test for Markdown sanitization
    - **Property 9: Sanitized Markdown contains no executable content**
    - fast-check generators mix normal Markdown with script tags, `on*` attributes, and `javascript:` links
    - **Validates: Requirements 13.3**

  - [x] 8.5 Implement the client-side filter
    - Create `frontend/src/lib/filterProjects.ts` with the same category and all-tags rule as the backend
    - _Requirements: 5.2, 5.3_

  - [ ]* 8.6 Write property test for filter correctness
    - **Property 5: Filter correctness**
    - Write one Hypothesis test for the backend filter and one fast-check test for `filterProjects`, both checking the same if-and-only-if rule
    - **Validates: Requirements 4.4, 4.5, 5.2, 5.3**

- [x] 9. Frontend pages
  - [x] 9.1 Build the Home page
    - Show the Owner's name, headline, introduction, and featured Projects that link to their detail pages
    - _Requirements: 2.1, 2.2, 2.4_

  - [x] 9.2 Build the Projects page
    - Create `ProjectBrowser` showing title, summary, category, tags, and thumbnail for each Project
    - Add category and tag filter controls using `filterProjects`
    - Show a loading indicator, an error message with retry, and an empty state with a clear-filters control
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [x] 9.3 Build the Project detail page
    - Create `app/projects/[id]/page.tsx` showing title, date, category, tags, write-up, optional repository and demo links, and images with alt text
    - Call `notFound()` for unknown ids and add a not-found page linking to Projects
    - Generate per-project title, description, and Open Graph metadata
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6, 6.7, 10.1, 10.2_

  - [x] 9.4 Build the About page
    - Read `content/about.md` at build time and render the biography, skills, and professional links
    - Show a resume download link when `content/resume.pdf` exists
    - _Requirements: 7.1, 7.2, 7.3_

  - [x] 9.5 Build the Contact page
    - Create `ContactForm` with name, email, and message fields and a 5000-character limit on the message
    - Show field errors from a 422 response, a confirmation and cleared form on success, and an error message that keeps entered values on 429 or 502
    - _Requirements: 8.1, 8.3, 8.5, 8.6, 8.8_

  - [x] 9.6 Add SEO metadata, sitemap, and robots
    - Set a unique title and description on every page
    - Add `app/sitemap.ts` listing all pages and Projects, and `app/robots.ts`
    - _Requirements: 10.1, 10.3_

  - [ ]* 9.7 Write component tests for the pages
    - With a mocked API client, test Home content, Projects loading, error, retry, and empty states, detail page optional links and not-found, About resume link, Contact success and failure states, theme default from a mocked `matchMedia`, and unique page metadata
    - _Requirements: 2.1, 2.2, 2.3, 5.4, 5.5, 5.6, 6.2, 6.3, 6.6, 7.2, 8.5, 8.6, 9.6, 10.1, 10.2_

- [x] 10. Checkpoint: frontend complete
  - Ensure all frontend lint, type checks, and tests pass and the build succeeds, ask the user if questions arise.

- [x] 11. Content
  - [x] 11.1 Add starter content
    - Add `content/about.md` with placeholder biography, skills, and links
    - Add one sample Project_Content_File per Project_Category so every page has data
    - Run `python -m app.validate_content` and confirm it passes
    - _Requirements: 3.1, 7.3_

- [x] 12. CI/CD and deployment
  - [x] 12.1 Create the CI workflow
    - Add `.github/workflows/ci.yml` triggered on push and pull request, with Python 3.15 and Node set up, running install, lint, type check, tests, both builds, and `python -m app.validate_content`
    - _Requirements: 11.1, 11.2, 11.3_

  - [x] 12.2 Add end-to-end, accessibility, and performance checks
    - Add Playwright tests for keyboard navigation with visible focus and for no horizontal scroll at 320, 768, and 1920 pixels in both themes
    - Run axe-core on every page for alt text and contrast
    - Add Lighthouse CI on the Home page with a mobile performance budget of 90, and add the job to `ci.yml`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 10.5_

  - [x] 12.3 Create the deploy workflow
    - Add `.github/workflows/deploy.yml` triggered by `workflow_run` of CI on `main` with a success conclusion, calling the Vercel and Render deploy hooks from GitHub secrets
    - Add a Render config file pinning Python 3.15 and the start command
    - _Requirements: 12.1, 12.2, 12.4, 12.5_

  - [x] 12.4 Finish the README and add the repository smoke check
    - Document install, run, test, build, content authoring, deployment setup, required GitHub secrets, environment variables, and custom domain setup
    - Add `scripts/check_repo.py`, run in CI, that checks the README sections, `.gitignore` entries, and that every `settings` field appears in `.env.example`
    - _Requirements: 1.3, 1.4, 1.5, 12.3_

- [-] 13. Final checkpoint
  - Ensure all CI jobs pass on GitHub and the deployed site loads over HTTPS, ask the user if questions arise.

## Notes

- Deployment behavior, HTTPS, custom domain, and CI failure marking are platform features and are verified manually on the first deploy.
- Property tests run at least 100 iterations each and are tagged `Feature: portfolio-website, Property N`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["2.1", "5.3", "8.1", "8.2", "8.3", "8.5"] },
    { "id": 3, "tasks": ["2.2", "5.1", "5.4", "5.5", "8.4"] },
    { "id": 4, "tasks": ["2.3", "2.4", "2.5", "2.6", "3.1", "5.2", "5.6", "11.1"] },
    { "id": 5, "tasks": ["3.2", "3.3", "5.7", "8.6"] },
    { "id": 6, "tasks": ["3.4", "5.8", "6.1"] },
    { "id": 7, "tasks": ["4", "6.2"] },
    { "id": 8, "tasks": ["7", "9.1", "9.2", "9.3", "9.4", "9.5", "9.6"] },
    { "id": 9, "tasks": ["9.7", "12.1"] },
    { "id": 10, "tasks": ["10", "12.2", "12.3"] },
    { "id": 11, "tasks": ["12.4"] },
    { "id": 12, "tasks": ["13"] }
  ]
}
```
