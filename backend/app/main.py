from __future__ import annotations

import os
from urllib.parse import urlsplit

import asyncpg
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.database import lifespan
from app.routers import router


def configured_origins() -> list[str]:
    origins = [
        value.strip().rstrip("/")
        for value in os.getenv("AEGIS_TRUSTED_ORIGINS", "").split(",")
        if value.strip()
    ]
    for origin in origins:
        parsed = urlsplit(origin)
        if (
            parsed.scheme not in {"http", "https"}
            or not parsed.netloc
            or parsed.path
            or parsed.query
            or parsed.fragment
            or "*" in origin
        ):
            raise RuntimeError("AEGIS_TRUSTED_ORIGINS must contain exact HTTP(S) origins without paths or wildcards.")
    return origins


app = FastAPI(
    title="AegisOps Defensive API",
    version="1.0.0",
    description="Tenant-scoped defensive security records. No active scanning or response controls are exposed.",
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=configured_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH"],
    allow_headers=["Authorization", "Content-Type"],
    max_age=600,
)
app.include_router(router)


@app.middleware("http")
async def apply_response_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Cache-Control"] = "no-store"
    return response


@app.get("/health/live", tags=["health"])
async def live_health():
    return {"status": "live"}


@app.get("/health/ready", tags=["health"])
async def ready_health():
    pool: asyncpg.Pool | None = getattr(app.state, "pool", None)
    if pool is None:
        raise HTTPException(status_code=503, detail="Database service unavailable.")
    try:
        async with pool.acquire() as connection:
            await connection.fetchval("SELECT 1")
    except (asyncpg.PostgresError, TimeoutError):
        raise HTTPException(status_code=503, detail="Database service unavailable.") from None
    return {"status": "ready"}
