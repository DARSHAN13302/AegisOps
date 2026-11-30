from __future__ import annotations

import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import asyncpg
from fastapi import HTTPException, Request


@asynccontextmanager
async def lifespan(app):
    database_url = os.getenv("DATABASE_URL")
    app.state.pool = (
        await asyncpg.create_pool(
            dsn=database_url,
            min_size=1,
            max_size=5,
            command_timeout=10,
        )
        if database_url
        else None
    )
    try:
        yield
    finally:
        if app.state.pool is not None:
            await app.state.pool.close()


async def get_connection(request: Request) -> AsyncIterator[asyncpg.Connection]:
    pool: asyncpg.Pool | None = getattr(request.app.state, "pool", None)
    if pool is None:
        raise HTTPException(status_code=503, detail="Database service unavailable.")

    async with pool.acquire() as connection:
        yield connection
