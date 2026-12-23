import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.mailer import Mailer, SmtpMailer
from app.middleware import install_security_middleware
from app.project_store import ProjectStore, resolve_content_dir
from app.rate_limiter import RateLimiter
from app.routes import contact, projects
from app.settings import SettingsError, load_settings


def create_app(
    mailer: Mailer | None = None,
    rate_limiter: RateLimiter | None = None,
    allowed_origin: str | None = None,
) -> FastAPI:
    """Build the app. Without an injected mailer, SMTP settings are required at startup.

    CORS is fixed at construction, so ALLOWED_ORIGIN is read here unless passed in.
    """
    origin = allowed_origin if allowed_origin is not None else os.environ.get("ALLOWED_ORIGIN", "")
    origin = origin.strip()
    if not origin:
        raise SettingsError("Missing required environment variables: ALLOWED_ORIGIN")

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.mailer = mailer if mailer is not None else SmtpMailer(load_settings())
        app.state.rate_limiter = rate_limiter if rate_limiter is not None else RateLimiter()
        app.state.project_store = ProjectStore.from_directory(resolve_content_dir())
        yield

    application = FastAPI(title="Portfolio API", lifespan=lifespan)
    install_security_middleware(application, origin)
    application.include_router(projects.router)
    application.include_router(contact.router)

    @application.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return application


app = create_app()
