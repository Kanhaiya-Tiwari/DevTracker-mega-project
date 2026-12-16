from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from types import SimpleNamespace
from app.database import engine, Base
from app.routers import auth, skills, logs, insights, analytics, leaderboard, settings, chat, blogs, proof_of_work
from sqlalchemy import text
import logging
import os
from prometheus_fastapi_instrumentator import Instrumentator
from app.metrics import registered_users
from app.services.activity import log_user_activity

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


def _feature_for_endpoint(endpoint: str) -> str:
    if "/skills" in endpoint:
        return "skills"
    if "/logs" in endpoint:
        return "study_logs"
    if "/analytics" in endpoint:
        return "analytics"
    if "/insights" in endpoint:
        return "insights"
    if "/leaderboard" in endpoint:
        return "leaderboard"
    if "/settings" in endpoint:
        return "settings"
    if "/chat" in endpoint:
        return "ai_coach"
    if "/blogs" in endpoint:
        return "community"
    if "/proof-of-work" in endpoint:
        return "proof_of_work"
    return "account"

@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Backward-compatible schema patch for existing DBs without Alembic migrations.
        # This prevents auth/login failures when newer model columns are missing.
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS bio VARCHAR(500) DEFAULT ''"))
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS location VARCHAR(100) DEFAULT ''"))
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS github_url VARCHAR(255) DEFAULT ''"))
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500) DEFAULT ''"))
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT TRUE"))
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()"))
        await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()"))
        user_count = await conn.execute(text("SELECT COUNT(*) FROM users"))
        registered_users.set(user_count.scalar_one())
        skills = await conn.execute(
            text(
                "SELECT s.id::text AS skill_id, s.user_id::text AS user_id, "
                "s.name AS skill_name, u.email AS email "
                "FROM skills AS s JOIN users AS u ON u.id = s.user_id"
            )
        )
        for skill in skills.mappings():
            log_user_activity(
                "skill_inventory_snapshot",
                user=SimpleNamespace(id=skill["user_id"], email=skill["email"]),
                feature="skills",
                skill_id=skill["skill_id"],
                skill_name=skill["skill_name"],
            )
    logger.info("DevTrackr backend started")
    yield
    await engine.dispose()

app = FastAPI(
    title="DevTrackr API",
    description="Intelligent Skill Execution System",
    version="1.0.0",
    lifespan=lifespan,
)


@app.middleware("http")
async def log_authenticated_feature_requests(request: Request, call_next):
    response = await call_next(request)
    user = getattr(request.state, "authenticated_user", None)
    route = request.scope.get("route")
    endpoint = getattr(route, "path", request.url.path)
    if (
        user is not None
        and request.url.path.startswith("/api/v1/")
        and request.url.path != "/api/v1/analytics/activity"
    ):
        log_user_activity(
            "api_request",
            user=user,
            feature=_feature_for_endpoint(endpoint),
            endpoint=endpoint,
            method=request.method,
            status_code=response.status_code,
        )
    return response


Instrumentator().instrument(app).expose(app, endpoint="/metrics", include_in_schema=False)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://devtrackr.io",
    ],
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,        prefix="/api/v1/auth",        tags=["auth"])
app.include_router(skills.router,      prefix="/api/v1/skills",      tags=["skills"])
app.include_router(logs.router,        prefix="/api/v1/logs",         tags=["logs"])
app.include_router(insights.router,    prefix="/api/v1/insights",     tags=["insights"])
app.include_router(analytics.router,   prefix="/api/v1/analytics",    tags=["analytics"])
app.include_router(leaderboard.router, prefix="/api/v1/leaderboard",  tags=["leaderboard"])
app.include_router(settings.router,    prefix="/api/v1/settings",     tags=["settings"])
app.include_router(chat.router,        prefix="/api/v1/chat",         tags=["chat"])
app.include_router(blogs.router,       prefix="/api/v1/blogs",        tags=["blogs"])
app.include_router(proof_of_work.router, prefix="/api/v1/proof-of-work", tags=["proof-of-work"])

# Create uploads directory and mount static files
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

@app.get("/")
async def root():
    return {
        "app": "DevTrackr API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health",
    }

@app.get("/health")
async def health(): return {"status": "ok", "service": "devtrackr"}