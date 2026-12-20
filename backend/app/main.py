from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from app.project_store import ProjectStore, resolve_content_dir
from app.routes import projects


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    app.state.project_store = ProjectStore.from_directory(resolve_content_dir())
    yield


app = FastAPI(title="Portfolio API", lifespan=lifespan)
app.include_router(projects.router)


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
