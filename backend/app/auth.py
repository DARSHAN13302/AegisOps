from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import time
from dataclasses import dataclass
from typing import Any

import asyncpg
from fastapi import Depends, Header, HTTPException, Request

_TOKEN_LABEL = b"aegisops-fastapi-token-v1"
_TOKEN_ISSUER = "aegisops-web"
_TOKEN_AUDIENCE = "aegisops-api"
_MAX_TOKEN_LIFETIME = 5 * 60
_BASE64URL = re.compile(r"^[A-Za-z0-9_-]+$")


class TokenValidationError(ValueError):
    pass


@dataclass(frozen=True)
class Principal:
    user_id: str
    tenant_id: str
    role: str


def _decode_segment(value: str) -> bytes:
    if not value or not _BASE64URL.fullmatch(value):
        raise TokenValidationError("Invalid token encoding.")
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def verify_access_token(token: str, secret: str, now: int | None = None) -> dict[str, Any]:
    if len(token) > 4096:
        raise TokenValidationError("Token is too large.")

    parts = token.split(".")
    if len(parts) != 3:
        raise TokenValidationError("Malformed token.")

    header_part, payload_part, signature_part = parts
    try:
        header = json.loads(_decode_segment(header_part))
        claims = json.loads(_decode_segment(payload_part))
        signature = _decode_segment(signature_part)
    except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as error:
        raise TokenValidationError("Malformed token.") from error

    if not isinstance(header, dict) or header.get("alg") != "HS256" or header.get("typ") != "JWT":
        raise TokenValidationError("Unsupported token algorithm.")

    signing_key = hmac.new(secret.encode(), _TOKEN_LABEL, hashlib.sha256).digest()
    expected = hmac.new(
        signing_key,
        f"{header_part}.{payload_part}".encode(),
        hashlib.sha256,
    ).digest()
    if not hmac.compare_digest(signature, expected):
        raise TokenValidationError("Invalid token signature.")

    if not isinstance(claims, dict):
        raise TokenValidationError("Invalid token claims.")

    current_time = int(time.time()) if now is None else now
    issued_at = claims.get("iat")
    expires_at = claims.get("exp")
    if (
        not isinstance(claims, dict)
        or claims.get("iss") != _TOKEN_ISSUER
        or claims.get("aud") != _TOKEN_AUDIENCE
        or not isinstance(claims.get("sub"), str)
        or not claims.get("sub")
        or not isinstance(claims.get("tenant_id"), str)
        or not claims.get("tenant_id")
        or not isinstance(claims.get("session_id"), str)
        or not claims.get("session_id")
        or isinstance(issued_at, bool)
        or not isinstance(issued_at, int)
        or isinstance(expires_at, bool)
        or not isinstance(expires_at, int)
        or issued_at > current_time + 30
        or expires_at <= current_time
        or expires_at <= issued_at
        or expires_at - issued_at > _MAX_TOKEN_LIFETIME
    ):
        raise TokenValidationError("Invalid token claims.")

    return claims


async def get_current_principal(
    request: Request,
    authorization: str | None = Header(default=None),
) -> Principal:
    if not authorization:
        raise HTTPException(status_code=401, detail="Bearer token required.")

    scheme, separator, token = authorization.partition(" ")
    if not separator or scheme.lower() != "bearer" or not token:
        raise HTTPException(status_code=401, detail="Bearer token required.")

    secret = os.getenv("BETTER_AUTH_SECRET")
    if not secret or len(secret) < 32:
        raise HTTPException(status_code=503, detail="API authorization unavailable.")

    try:
        claims = verify_access_token(token, secret)
    except TokenValidationError as error:
        raise HTTPException(status_code=401, detail="Invalid or expired bearer token.") from error

    pool: asyncpg.Pool | None = getattr(request.app.state, "pool", None)
    if pool is None:
        raise HTTPException(status_code=503, detail="Database service unavailable.")

    membership = await pool.fetchrow(
        """
        SELECT m.role
        FROM aegis_memberships AS m
        INNER JOIN aegis_tenants AS t ON t.id = m.tenant_id
        INNER JOIN "session" AS s ON s."userId" = m.user_id
        WHERE m.user_id = $1 AND m.tenant_id = $2 AND s.id = $3
          AND s."expiresAt" > now() AND t.status = 'active'
        LIMIT 1
        """,
        claims["sub"],
        claims["tenant_id"],
        claims["session_id"],
    )
    if membership is None:
        raise HTTPException(status_code=403, detail="Tenant access is not authorized.")

    return Principal(
        user_id=claims["sub"],
        tenant_id=claims["tenant_id"],
        role=membership["role"],
    )


def require_writer(principal: Principal) -> Principal:
    if principal.role not in {"owner", "admin", "analyst"}:
        raise HTTPException(status_code=403, detail="This role cannot modify security records.")
    return principal
