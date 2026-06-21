from contextlib import asynccontextmanager
from pathlib import Path

import sentry_sdk
from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from starlette.responses import Response
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import settings

_DEV_JWT_SECRET = "stellar-memories-dev-secret-change-in-production"

if settings.environment == "production" and (
    not settings.jwt_secret or settings.jwt_secret == _DEV_JWT_SECRET
):
    raise RuntimeError(
        "JWT_SECRET must be set to a strong value when ENVIRONMENT=production"
    )
from app.database import SessionLocal, get_db, init_db
from app.deps import seed_admin
from app.routers import albums, auth, companion, diary, galaxy, galaxy_graffiti, mosaic, photos, presence, share, time_capsules, voice_messages
from app.tasks.time_capsules import process_due_time_capsules

if settings.sentry_dsn:
    sentry_sdk.init(
        dsn=settings.sentry_dsn,
        environment=settings.environment,
        integrations=[FastApiIntegration()],
        traces_sample_rate=0.1,
        send_default_pii=False,
    )


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    db = SessionLocal()
    try:
        seed_admin(db)
    finally:
        db.close()
    yield


app = FastAPI(title="星忆录 API", lifespan=lifespan)

origins = [origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def uploads_cors_middleware(request: Request, call_next):
    """StaticFiles mount may omit CORS headers — required for WebGL crossOrigin textures."""
    if request.method == "OPTIONS" and request.url.path.startswith("/uploads"):
        origin = request.headers.get("origin")
        if origin and origin in origins:
            return Response(
                status_code=204,
                headers={
                    "Access-Control-Allow-Origin": origin,
                    "Access-Control-Allow-Credentials": "true",
                    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
                    "Access-Control-Allow-Headers": "*",
                    "Vary": "Origin",
                },
            )
    response = await call_next(request)
    if request.url.path.startswith("/uploads"):
        origin = request.headers.get("origin")
        if origin and origin in origins:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
            response.headers.setdefault("Vary", "Origin")
    return response


app.include_router(galaxy.router)
app.include_router(galaxy_graffiti.router)
app.include_router(mosaic.router)
app.include_router(auth.router)
app.include_router(albums.router)
app.include_router(companion.router)
app.include_router(diary.router)
app.include_router(time_capsules.router)
app.include_router(photos.router)
app.include_router(presence.router)
app.include_router(share.router)
app.include_router(voice_messages.router)

upload_path = Path(__file__).resolve().parents[1] / settings.upload_dir
upload_path.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(upload_path)), name="uploads")


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db_status = "ok"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "error"

    overall = "ok" if db_status == "ok" else "degraded"
    return {
        "status": overall,
        "database": db_status,
        "version": "0.1.0",
    }


@app.post("/api/internal/time-capsules/process")
def process_time_capsules_cron(
    request: Request,
    db: Session = Depends(get_db),
):
    secret = request.headers.get("X-Cron-Secret", "")
    if not settings.cron_secret or secret != settings.cron_secret:
        return Response(status_code=404)
    return process_due_time_capsules(db)
