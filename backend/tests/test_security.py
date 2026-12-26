from __future__ import annotations

import base64
import hashlib
import hmac
import json
import time
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from httpx import ASGITransport, AsyncClient
from starlette.requests import Request

from app.auth import Principal, TokenValidationError, get_current_principal, require_scope, verify_access_token
from app.database import get_connection
from app.main import app
from app.schemas import EventCreate, IncidentCreate, redact_metadata, redact_text

_SECRET = "test-only-secret-material-long-enough-for-hmac"
_LABEL = b"aegisops-fastapi-token-v1"
_NOW = int(time.time())


def _segment(value: dict) -> str:
    return base64.urlsafe_b64encode(json.dumps(value, separators=(",", ":")).encode()).decode().rstrip("=")


def _token(*, subject="user-1", tenant="tenant-1", session_id="session-1", issued_at=None, expires_at=None, audience="aegisops-api", token_id="4e2d7c52-0b97-4c9f-97ee-9b8fefabc7e1", scopes=None) -> str:
    issued_at = int(time.time()) if issued_at is None else issued_at
    expires_at = issued_at + 300 if expires_at is None else expires_at
    header = _segment({"alg": "HS256", "typ": "JWT"})
    payload = _segment({
        "sub": subject,
        "tenant_id": tenant,
        "session_id": session_id,
        "jti": token_id,
        "scope": ["assets:read", "events:read", "alerts:read", "incidents:read", "integrations:read", "audit:read"] if scopes is None else scopes,
        "iss": "aegisops-web",
        "aud": audience,
        "iat": issued_at,
        "exp": expires_at,
    })
    signing_key = hmac.new(_SECRET.encode(), _LABEL, hashlib.sha256).digest()
    signature = hmac.new(signing_key, f"{header}.{payload}".encode(), hashlib.sha256).digest()
    encoded_signature = base64.urlsafe_b64encode(signature).decode().rstrip("=")
    return f"{header}.{payload}.{encoded_signature}"


def test_valid_token_has_short_lifetime_and_expected_audience():
    claims = verify_access_token(
        _token(issued_at=_NOW, expires_at=_NOW + 300),
        _SECRET,
        now=_NOW + 100,
    )
    assert claims["sub"] == "user-1"
    assert claims["tenant_id"] == "tenant-1"
    assert claims["jti"] == "4e2d7c52-0b97-4c9f-97ee-9b8fefabc7e1"
    assert "events:read" in claims["scope"]


@pytest.mark.parametrize(
    "token",
    [
        _token(issued_at=_NOW - 300, expires_at=_NOW - 1),
        _token(issued_at=_NOW, audience="another-api"),
        _token(issued_at=_NOW, expires_at=_NOW + 600),
        _token(issued_at=_NOW, token_id="not-a-uuid"),
        _token(issued_at=_NOW, scopes=["root:admin"]),
        "not.a.jwt",
    ],
)
def test_invalid_or_expired_tokens_are_rejected(token: str):
    with pytest.raises(TokenValidationError):
        verify_access_token(token, _SECRET, now=_NOW + 100)


def test_signature_tampering_is_rejected():
    token = _token()
    parts = token.split(".")
    parts[1] = _segment({"sub": "other-user", "tenant_id": "tenant-1", "session_id": "session-1", "iss": "aegisops-web", "aud": "aegisops-api", "iat": 1_800_000_000, "exp": 1_800_000_300})
    with pytest.raises(TokenValidationError):
        verify_access_token(".".join(parts), _SECRET, now=1_800_000_100)


def test_event_requires_timezone_and_redacts_sensitive_values():
    with pytest.raises(ValueError):
        EventCreate(
            deduplication_key="event-1",
            severity="high",
            category="auth",
            source="test",
            title="Failed sign-in",
            description="Contact user@example.com with Bearer super-secret",
            occurred_at="2026-11-30T10:00:00",
        )

    clean = EventCreate(
        deduplication_key="event-1",
        severity="high",
        category="auth",
        source="test",
        title="Failed sign-in",
        description="Contact user@example.com with Bearer super-secret",
        occurred_at="2026-11-30T10:00:00Z",
        redacted_payload={"route": "/login", "password": "do-not-store", "unapproved": "discard"},
    )
    assert "user@example.com" not in clean.description
    assert clean.redacted_payload["password"] == "do-not-store"
    assert redact_metadata(clean.redacted_payload) == {"route": "/login"}
    assert "Bearer super-secret" not in redact_text("Bearer super-secret")
    assert "sk_live_0123456789abcdefghijkl" not in redact_text("sk_live_0123456789abcdefghijkl")
    assert "eyJabcdefghijk.abcdefghijk.abcdefghijk" not in redact_text("eyJabcdefghijk.abcdefghijk.abcdefghijk")
    incident = IncidentCreate(title="Alert", description="Reach user@example.com", severity="high")
    assert "user@example.com" not in incident.description


class FakePool:
    def __init__(self, membership):
        self.membership = membership
        self.query = None

    async def fetchrow(self, query, user_id, tenant_id, session_id):
        self.query = (query, user_id, tenant_id, session_id)
        return self.membership


def _request(pool) -> Request:
    app = SimpleNamespace(state=SimpleNamespace(pool=pool))
    return Request({"type": "http", "method": "GET", "path": "/v1/me", "headers": [], "app": app})


def _credentials(token: str) -> HTTPAuthorizationCredentials:
    return HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)


@pytest.mark.asyncio
async def test_missing_bearer_credentials_returns_401():
    with pytest.raises(HTTPException) as error:
        await get_current_principal(_request(FakePool({"role": "owner"})), None)
    assert error.value.status_code == 401


def test_openapi_declares_bearer_security_on_versioned_api_routes():
    schema = app.openapi()
    assert schema["components"]["securitySchemes"]["BearerAuth"] == {
        "type": "http",
        "scheme": "bearer",
    }
    for path, methods in schema["paths"].items():
        if not path.startswith("/v1/"):
            continue
        for method in ("get", "post", "patch"):
            operation = methods.get(method)
            if operation is None:
                continue
            assert {"BearerAuth": []} in operation["security"]
            assert "401" in operation["responses"]


@pytest.mark.asyncio
async def test_authorization_rechecks_user_and_tenant_membership(monkeypatch):
    monkeypatch.setenv("AEGIS_SERVICE_TOKEN_SECRET", _SECRET)
    pool = FakePool({"role": "analyst"})
    principal = await get_current_principal(_request(pool), _credentials(_token()))
    assert (principal.user_id, principal.tenant_id, principal.role) == ("user-1", "tenant-1", "analyst")
    assert principal.token_id == "4e2d7c52-0b97-4c9f-97ee-9b8fefabc7e1"
    assert "assets:read" in principal.scopes
    assert pool.query[1:] == ("user-1", "tenant-1", "session-1")
    assert 's."userId" = m.user_id' in pool.query[0]
    assert "m.user_id = $1 AND m.tenant_id = $2 AND s.id = $3" in pool.query[0]


@pytest.mark.asyncio
async def test_missing_membership_denies_tenant_access(monkeypatch):
    monkeypatch.setenv("AEGIS_SERVICE_TOKEN_SECRET", _SECRET)
    with pytest.raises(HTTPException) as error:
        await get_current_principal(_request(FakePool(None)), _credentials(_token()))
    assert error.value.status_code == 403


def test_missing_scope_is_denied():
    principal = Principal(
        user_id="user-1",
        tenant_id="tenant-1",
        role="analyst",
        token_id="4e2d7c52-0b97-4c9f-97ee-9b8fefabc7e1",
        scopes=frozenset({"events:read"}),
    )
    with pytest.raises(HTTPException) as error:
        require_scope(principal, "events:write")
    assert error.value.status_code == 403


@pytest.mark.asyncio
async def test_weak_signing_secret_fails_closed(monkeypatch):
    monkeypatch.setenv("AEGIS_SERVICE_TOKEN_SECRET", "weak-key")
    with pytest.raises(HTTPException) as error:
        await get_current_principal(_request(FakePool({"role": "owner"})), _credentials(_token()))
    assert error.value.status_code == 503


class FakeRecordConnection:
    def __init__(self):
        self.calls = []

    async def fetch(self, query, *args):
        self.calls.append((query, args))
        return [{"id": "row-1"}, {"id": "row-2"}]


@pytest.mark.asyncio
@pytest.mark.parametrize("path", ["/v1/assets", "/v1/events", "/v1/alerts", "/v1/incidents", "/v1/integrations", "/v1/audit"])
async def test_list_endpoints_scope_every_page_to_authenticated_user_and_tenant(path):
    principal = Principal(
        user_id="user-1",
        tenant_id="tenant-1",
        role="analyst",
        token_id="4e2d7c52-0b97-4c9f-97ee-9b8fefabc7e1",
        scopes=frozenset({"assets:read", "events:read", "alerts:read", "incidents:read", "integrations:read", "audit:read"}),
    )
    connection = FakeRecordConnection()

    async def current_principal():
        return principal

    async def database_connection():
        yield connection

    app.dependency_overrides[get_current_principal] = current_principal
    app.dependency_overrides[get_connection] = database_connection
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get(f"{path}?limit=1&offset=2")

        assert response.status_code == 200
        assert response.json() == {
            "data": [{"id": "row-1"}],
            "pagination": {"limit": 1, "offset": 2, "next_offset": 3},
        }
        query, args = connection.calls[0]
        assert "WHERE tenant_id = $1 AND user_id = $2" in query
        if path == "/v1/integrations":
            assert "details" not in query
        assert args == ("tenant-1", "user-1", 2, 2)
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_viewer_cannot_create_assets_even_with_write_scope():
    principal = Principal(
        user_id="user-1",
        tenant_id="tenant-1",
        role="viewer",
        token_id="4e2d7c52-0b97-4c9f-97ee-9b8fefabc7e1",
        scopes=frozenset({"assets:write"}),
    )
    connection = FakeRecordConnection()

    async def current_principal():
        return principal

    async def database_connection():
        yield connection

    app.dependency_overrides[get_current_principal] = current_principal
    app.dependency_overrides[get_connection] = database_connection
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.post(
                "/v1/assets",
                json={"name": "workstation", "asset_type": "endpoint"},
            )

        assert response.status_code == 403
        assert connection.calls == []
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_viewer_cannot_create_incidents_even_with_write_scope():
    principal = Principal(
        user_id="user-1",
        tenant_id="tenant-1",
        role="viewer",
        token_id="4e2d7c52-0b97-4c9f-97ee-9b8fefabc7e1",
        scopes=frozenset({"incidents:write"}),
    )
    connection = FakeRecordConnection()

    async def current_principal():
        return principal

    async def database_connection():
        yield connection

    app.dependency_overrides[get_current_principal] = current_principal
    app.dependency_overrides[get_connection] = database_connection
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.post(
                "/v1/incidents",
                json={"title": "Suspicious activity", "description": "Review user@example.com", "severity": "high"},
            )

        assert response.status_code == 403
        assert connection.calls == []
    finally:
        app.dependency_overrides.clear()
