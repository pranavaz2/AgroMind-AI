from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.dependencies import get_leaf_model
from app.routes import health_routes, prediction_routes
from app.routers import auth, community, farms, feedback, notifications, scans, upload, voice, weather
from init_db import init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Auto-create all database tables on startup
    init_db()
    get_leaf_model()
    yield


settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="AgroMind unified backend — AI predictions + all app APIs.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if not settings.is_production else settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Original AI prediction routes (kept for backward compat) ──────────
app.include_router(health_routes.router, prefix=settings.api_prefix)
app.include_router(prediction_routes.router, prefix=settings.api_prefix)

# ── New unified backend routes (replaces Node.js) ─────────────────────
app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(farms.router, prefix=settings.api_prefix)
app.include_router(scans.router, prefix=settings.api_prefix)
app.include_router(weather.router, prefix=settings.api_prefix)
app.include_router(community.router, prefix=settings.api_prefix)
app.include_router(voice.router, prefix=settings.api_prefix)
app.include_router(notifications.router, prefix=settings.api_prefix)
app.include_router(upload.router, prefix=settings.api_prefix)
app.include_router(feedback.router, prefix=settings.api_prefix)


def health_payload():
    return {
        "success": True,
        "service": "agromind-ai-service",
        "status": "healthy",
        "api_prefix": settings.api_prefix,
    }


@app.get("/")
async def root():
    return {
        "success": True,
        "message": "AgroMind unified backend is running.",
        "docs": "/docs",
    }


@app.get("/health")
async def health():
    return health_payload()


@app.get("/api/v1/health")
async def prefixed_health():
    return health_payload()
