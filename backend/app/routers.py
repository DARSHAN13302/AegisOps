from __future__ import annotations

import json
from datetime import datetime, timezone
from uuid import uuid4

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.auth import Principal, get_current_principal, require_scope, require_writer
from app.database import get_connection
from app.schemas import (
    AlertCreate,
    AlertStatusUpdate,
    AssetCreate,
    EventCreate,
    IncidentCreate,
    IncidentStatusUpdate,
    redact_metadata,
    redact_text,
)

router = APIRouter(
    prefix="/v1",
    responses={
        401: {"description": "Bearer token is missing or invalid."},
        403: {"description": "The authenticated principal is not authorized for this operation."},
    },
)


def _page_data(rows: list[asyncpg.Record], limit: int, offset: int):
    has_more = len(rows) > limit
    page = rows[:limit]
    return {
        "data": [dict(row) for row in page],
        "pagination": {
            "limit": limit,
            "offset": offset,
            "next_offset": offset + limit if has_more else None,
        },
    }


@router.get("/me")
async def get_current_user(principal: Principal = Depends(get_current_principal)):
    return {
        "user_id": principal.user_id,
        "tenant_id": principal.tenant_id,
        "role": principal.role,
    }


@router.get("/assets")
async def list_assets(
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0, le=10_000),
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "assets:read")
    rows = await connection.fetch(
        """
        SELECT id, name, asset_type, hostname, address::text AS address,
               status, criticality, attributes, created_at, updated_at
        FROM aegis_assets
        WHERE tenant_id = $1 AND user_id = $2
        ORDER BY created_at DESC
        LIMIT $3 OFFSET $4
        """,
        principal.tenant_id,
        principal.user_id,
        limit + 1,
        offset,
    )
    return _page_data(rows, limit, offset)


@router.post("/assets", status_code=status.HTTP_201_CREATED)
async def create_asset(
    asset: AssetCreate,
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "assets:write")
    require_writer(principal)
    asset_id = str(uuid4())
    async with connection.transaction():
        row = await connection.fetchrow(
            """
            INSERT INTO aegis_assets
              (id, tenant_id, user_id, name, asset_type, hostname, address, status, criticality, attributes)
            VALUES ($1, $2, $3, $4, $5, $6, $7::inet, $8, $9, '{}'::jsonb)
            RETURNING id, name, asset_type, hostname, address::text AS address,
                      status, criticality, created_at, updated_at
            """,
            asset_id,
            principal.tenant_id,
            principal.user_id,
            asset.name,
            asset.asset_type,
            asset.hostname,
            str(asset.address) if asset.address else None,
            asset.status,
            asset.criticality,
        )

        await connection.execute(
            """
            INSERT INTO aegis_audit_records
              (id, tenant_id, user_id, actor_id, correlation_id, action, resource_type, resource_id, outcome, metadata)
            VALUES ($1, $2, $3, $3, $4, 'asset.create', 'asset', $5, 'success', $6::jsonb)
            """,
            str(uuid4()), principal.tenant_id, principal.user_id, str(uuid4()), asset_id,
            json.dumps({"asset_type": asset.asset_type, "criticality": asset.criticality}),
        )
    return dict(row)


@router.get("/events")
async def list_events(
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0, le=10_000),
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "events:read")
    rows = await connection.fetch(
        """
        SELECT id, correlation_id, severity, category, source, title, description,
               occurred_at, received_at, redacted_payload
        FROM aegis_security_events
        WHERE tenant_id = $1 AND user_id = $2
        ORDER BY occurred_at DESC
        LIMIT $3 OFFSET $4
        """,
        principal.tenant_id,
        principal.user_id,
        limit + 1,
        offset,
    )
    return _page_data(rows, limit, offset)


@router.post("/events", status_code=status.HTTP_201_CREATED)
async def create_event(
    event: EventCreate,
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "events:write")
    require_writer(principal)
    event_id = str(uuid4())
    correlation_id = event.correlation_id or str(uuid4())
    safe_title = redact_text(event.title)
    safe_description = redact_text(event.description)
    safe_payload = redact_metadata(event.redacted_payload)

    async with connection.transaction():
        row = await connection.fetchrow(
            """
            INSERT INTO aegis_security_events
              (id, tenant_id, user_id, correlation_id, deduplication_key, severity,
               category, source, title, description, occurred_at, redacted_payload)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb)
            ON CONFLICT (tenant_id, deduplication_key) DO NOTHING
            RETURNING id, correlation_id, severity, category, source, title, description,
                      occurred_at, received_at, redacted_payload
            """,
            event_id,
            principal.tenant_id,
            principal.user_id,
            correlation_id,
            event.deduplication_key,
            event.severity,
            event.category,
            event.source,
            safe_title,
            safe_description,
            event.occurred_at,
            json.dumps(safe_payload),
        )
        if row is None:
            raise HTTPException(status_code=409, detail="An event with this deduplication key already exists.")

        await connection.execute(
            """
            INSERT INTO aegis_audit_records
              (id, tenant_id, user_id, actor_id, correlation_id, action, resource_type, resource_id, outcome, metadata)
            VALUES ($1, $2, $3, $3, $4, 'event.ingest', 'security_event', $5, 'success', $6::jsonb)
            """,
            str(uuid4()),
            principal.tenant_id,
            principal.user_id,
            correlation_id,
            event_id,
            json.dumps({"severity": event.severity, "category": event.category, "source": event.source}),
        )

    return dict(row)


@router.get("/alerts")
async def list_alerts(
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0, le=10_000),
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "alerts:read")
    rows = await connection.fetch(
        """
        SELECT id, event_id, title, description, severity, status, created_at, updated_at
        FROM aegis_alerts
        WHERE tenant_id = $1 AND user_id = $2
        ORDER BY created_at DESC
        LIMIT $3 OFFSET $4
        """,
        principal.tenant_id,
        principal.user_id,
        limit + 1,
        offset,
    )
    return _page_data(rows, limit, offset)


@router.post("/alerts", status_code=status.HTTP_201_CREATED)
async def create_alert(
    alert: AlertCreate,
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "alerts:write")
    require_writer(principal)
    alert_id = str(uuid4())
    safe_title = redact_text(alert.title)
    safe_description = redact_text(alert.description)

    async with connection.transaction():
        if alert.event_id is not None:
            event = await connection.fetchrow(
                "SELECT id FROM aegis_security_events WHERE id = $1 AND tenant_id = $2 AND user_id = $3 LIMIT 1",
                alert.event_id,
                principal.tenant_id,
                principal.user_id,
            )
            if event is None:
                raise HTTPException(status_code=404, detail="Related event not found.")

        row = await connection.fetchrow(
            """
            INSERT INTO aegis_alerts
              (id, tenant_id, user_id, event_id, deduplication_key, title, description, severity, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'active')
            ON CONFLICT (tenant_id, deduplication_key) DO NOTHING
            RETURNING id, event_id, title, description, severity, status, created_at, updated_at
            """,
            alert_id,
            principal.tenant_id,
            principal.user_id,
            alert.event_id,
            alert.deduplication_key,
            safe_title,
            safe_description,
            alert.severity,
        )
        if row is None:
            raise HTTPException(status_code=409, detail="An alert with this deduplication key already exists.")

        await connection.execute(
            """
            INSERT INTO aegis_audit_records
              (id, tenant_id, user_id, actor_id, correlation_id, action, resource_type, resource_id, outcome, metadata)
            VALUES ($1, $2, $3, $3, $4, 'alert.create', 'alert', $5, 'success', $6::jsonb)
            """,
            str(uuid4()),
            principal.tenant_id,
            principal.user_id,
            str(uuid4()),
            alert_id,
            json.dumps({"severity": alert.severity}),
        )
    return dict(row)


@router.patch("/alerts/{alert_id}")
async def update_alert_status(
    alert_id: str,
    update: AlertStatusUpdate,
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "alerts:write")
    require_writer(principal)

    async with connection.transaction():
        current = await connection.fetchrow(
            """
            SELECT status FROM aegis_alerts
            WHERE id = $1 AND tenant_id = $2 AND user_id = $3
            FOR UPDATE
            """,
            alert_id,
            principal.tenant_id,
            principal.user_id,
        )
        if current is None:
            raise HTTPException(status_code=404, detail="Alert not found.")

        previous_status = current["status"]
        if previous_status == update.status:
            return {"id": alert_id, "status": previous_status, "changed": False}
        if previous_status == "resolved" or (
            previous_status == "acknowledged" and update.status != "resolved"
        ):
            raise HTTPException(status_code=409, detail="This alert status transition is not allowed.")

        updated = await connection.fetchrow(
            """
            UPDATE aegis_alerts
            SET status = $1, updated_at = $2
            WHERE id = $3 AND tenant_id = $4 AND user_id = $5
            RETURNING id, event_id, title, description, severity, status, created_at, updated_at
            """,
            update.status,
            datetime.now(timezone.utc),
            alert_id,
            principal.tenant_id,
            principal.user_id,
        )
        await connection.execute(
            """
            INSERT INTO aegis_audit_records
              (id, tenant_id, user_id, actor_id, correlation_id, action, resource_type, resource_id, outcome, metadata)
            VALUES ($1, $2, $3, $3, $4, 'alert.status_change', 'alert', $5, 'success', $6::jsonb)
            """,
            str(uuid4()),
            principal.tenant_id,
            principal.user_id,
            str(uuid4()),
            alert_id,
            json.dumps({"from": previous_status, "to": update.status}),
        )

    return dict(updated)


@router.get("/incidents")
async def list_incidents(
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0, le=10_000),
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "incidents:read")
    rows = await connection.fetch(
        """
        SELECT id, title, description, severity, status, created_at, updated_at
        FROM aegis_incidents
        WHERE tenant_id = $1 AND user_id = $2
        ORDER BY created_at DESC
        LIMIT $3 OFFSET $4
        """,
        principal.tenant_id,
        principal.user_id,
        limit + 1,
        offset,
    )
    return _page_data(rows, limit, offset)


@router.post("/incidents", status_code=status.HTTP_201_CREATED)
async def create_incident(
    incident: IncidentCreate,
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "incidents:write")
    require_writer(principal)
    incident_id = str(uuid4())
    correlation_id = str(uuid4())

    async with connection.transaction():
        row = await connection.fetchrow(
            """
            INSERT INTO aegis_incidents
              (id, tenant_id, user_id, title, description, severity, status)
            VALUES ($1, $2, $3, $4, $5, $6, 'triage')
            RETURNING id, title, description, severity, status, created_at, updated_at
            """,
            incident_id,
            principal.tenant_id,
            principal.user_id,
            incident.title,
            incident.description,
            incident.severity,
        )
        await connection.execute(
            """
            INSERT INTO aegis_audit_records
              (id, tenant_id, user_id, actor_id, correlation_id, action, resource_type, resource_id, outcome, metadata)
            VALUES ($1, $2, $3, $3, $4, 'incident.create', 'incident', $5, 'success', $6::jsonb)
            """,
            str(uuid4()),
            principal.tenant_id,
            principal.user_id,
            correlation_id,
            incident_id,
            json.dumps({"severity": incident.severity, "status": "triage"}),
        )

    return dict(row)


_INCIDENT_TRANSITIONS = {
    "triage": {"investigation", "containment_planned", "closed"},
    "investigation": {"containment_planned", "recovery", "closed"},
    "containment_planned": {"investigation", "recovery", "closed"},
    "recovery": {"closed"},
    "closed": set(),
}


@router.patch("/incidents/{incident_id}")
async def update_incident_status(
    incident_id: str,
    update: IncidentStatusUpdate,
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "incidents:write")
    require_writer(principal)

    async with connection.transaction():
        current = await connection.fetchrow(
            """
            SELECT status FROM aegis_incidents
            WHERE id = $1 AND tenant_id = $2 AND user_id = $3
            FOR UPDATE
            """,
            incident_id,
            principal.tenant_id,
            principal.user_id,
        )
        if current is None:
            raise HTTPException(status_code=404, detail="Incident not found.")

        previous_status = current["status"]
        if update.status == previous_status:
            return {"id": incident_id, "status": previous_status, "changed": False}
        if update.status not in _INCIDENT_TRANSITIONS[previous_status]:
            raise HTTPException(status_code=409, detail="This incident status transition is not allowed.")

        updated = await connection.fetchrow(
            """
            UPDATE aegis_incidents
            SET status = $1, updated_at = $2
            WHERE id = $3 AND tenant_id = $4 AND user_id = $5
            RETURNING id, title, description, severity, status, created_at, updated_at
            """,
            update.status,
            datetime.now(timezone.utc),
            incident_id,
            principal.tenant_id,
            principal.user_id,
        )
        await connection.execute(
            """
            INSERT INTO aegis_audit_records
              (id, tenant_id, user_id, actor_id, correlation_id, action, resource_type, resource_id, outcome, metadata)
            VALUES ($1, $2, $3, $3, $4, 'incident.status_change', 'incident', $5, 'success', $6::jsonb)
            """,
            str(uuid4()),
            principal.tenant_id,
            principal.user_id,
            str(uuid4()),
            incident_id,
            json.dumps({"from": previous_status, "to": update.status}),
        )

    return dict(updated)


@router.get("/integrations")
async def list_integration_status(
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0, le=10_000),
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "integrations:read")
    rows = await connection.fetch(
        """
        SELECT provider, status, last_sync_at, updated_at
        FROM aegis_integration_status
        WHERE tenant_id = $1 AND user_id = $2
        ORDER BY provider ASC
        LIMIT $3 OFFSET $4
        """,
        principal.tenant_id,
        principal.user_id,
        limit + 1,
        offset,
    )
    return _page_data(rows, limit, offset)


@router.get("/audit")
async def list_audit_records(
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0, le=10_000),
    principal: Principal = Depends(get_current_principal),
    connection: asyncpg.Connection = Depends(get_connection),
):
    require_scope(principal, "audit:read")
    rows = await connection.fetch(
        """
        SELECT id, actor_id, correlation_id, action, resource_type, resource_id,
               outcome, metadata, created_at
        FROM aegis_audit_records
        WHERE tenant_id = $1 AND user_id = $2
        ORDER BY created_at DESC
        LIMIT $3 OFFSET $4
        """,
        principal.tenant_id,
        principal.user_id,
        limit + 1,
        offset,
    )
    return _page_data(rows, limit, offset)
