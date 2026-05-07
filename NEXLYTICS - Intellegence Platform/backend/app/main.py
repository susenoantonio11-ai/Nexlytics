"""
NEXLYTICS Backend - FastAPI Application Entry Point
====================================================
Run: uvicorn app.main:app --reload --port 8000
Docs: http://localhost:8000/docs
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from pathlib import Path

from app.core.config import settings
from app.database.session import init_db
from app.api import auth_router, dataset_router, experiment_router, realtime_router, geo_router
from app.database import geo_models  # ensure tables registered


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize database on startup."""
    init_db()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "Nexlytics Realtime Intelligence Engine. "
        "Multi-model AI analytics platform with Method Monitor (Explainable AI). "
        "Built following CRISP-DM methodology."
    ),
    lifespan=lifespan,
)

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth_router.router)
app.include_router(dataset_router.router)
app.include_router(experiment_router.router)
app.include_router(realtime_router.router)
app.include_router(geo_router.router)


@app.get("/")
def root():
    """API status endpoint."""
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "online",
        "docs": "/docs",
        "tagline": "See Everything. Decide Faster.",
        "components": {
            "auth": "/api/auth",
            "datasets": "/api/datasets",
            "experiments": "/api/experiments",
            "realtime_websocket": "/api/realtime/ws",
            "geospatial": "/api/geo",
        }
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


# Serve static frontend (HTML pages already built)
project_root = Path(__file__).resolve().parents[2]
if (project_root / "index.html").exists():
    app.mount(
        "/static",
        StaticFiles(directory=str(project_root)),
        name="static",
    )
