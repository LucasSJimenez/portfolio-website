from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.mailer import Mailer, SmtpMailer
from app.project_store import ProjectStore, resolve_content_dir
from app.rate_limiter import RateLimiter
from app.routes import contact, projects
from app.settings import load_settings


def create_app(mailer: Mailer | None = None, rate_limiter: RateLimiter | None = None) -> FastAPI:
    """Build the app. Without an injected mailer, SMTP settings are required at startup."""

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.mailer = mailer if mailer is not None else SmtpMailer(load_settings())
        app.state.rate_limiter = rate_limiter if rate_limiter is not None else RateLimiter()
        app.state.project_store = ProjectStore.from_directory(resolve_content_dir())
        yield

    application = FastAPI(title="Portfolio API", lifespan=lifespan)
    application.include_router(projects.router)
    application.include_router(contact.router)

    @application.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return application


app = create_app()
