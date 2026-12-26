import { and, desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { db } from '@/lib/db'
import {
  aegisAssets,
  aegisAuditRecords,
  aegisIncidents,
  aegisSecurityEvents,
} from '@/lib/db/schema'
import { getTenantContext } from '@/lib/server/tenant-context'
import { readBoundedRequestBody } from '@/lib/server/request-body'
import {
  hasExplicitTimezone,
  isOneOf,
  isRecord,
  readBoundedText,
  redactSensitiveText,
  sanitizeEventMetadata,
} from '@/lib/aegisops-records'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const context = await getTenantContext()
    if (!context) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })

    const scope = and(
      eq(aegisAssets.tenantId, context.tenant.id),
      eq(aegisAssets.userId, context.user.id),
    )
    const [assets, events, incidents] = await Promise.all([
      db.select({
        id: aegisAssets.id,
        name: aegisAssets.name,
        assetType: aegisAssets.assetType,
        hostname: aegisAssets.hostname,
        status: aegisAssets.status,
        criticality: aegisAssets.criticality,
        createdAt: aegisAssets.createdAt,
      }).from(aegisAssets).where(scope).orderBy(desc(aegisAssets.createdAt)).limit(50),
      db.select({
        id: aegisSecurityEvents.id,
        correlationId: aegisSecurityEvents.correlationId,
        severity: aegisSecurityEvents.severity,
        category: aegisSecurityEvents.category,
        source: aegisSecurityEvents.source,
        title: aegisSecurityEvents.title,
        description: aegisSecurityEvents.description,
        occurredAt: aegisSecurityEvents.occurredAt,
        receivedAt: aegisSecurityEvents.receivedAt,
      }).from(aegisSecurityEvents).where(and(
        eq(aegisSecurityEvents.tenantId, context.tenant.id),
        eq(aegisSecurityEvents.userId, context.user.id),
      )).orderBy(desc(aegisSecurityEvents.occurredAt)).limit(50),
      db.select({
        id: aegisIncidents.id,
        title: aegisIncidents.title,
        description: aegisIncidents.description,
        severity: aegisIncidents.severity,
        status: aegisIncidents.status,
        createdAt: aegisIncidents.createdAt,
        updatedAt: aegisIncidents.updatedAt,
      }).from(aegisIncidents).where(and(
        eq(aegisIncidents.tenantId, context.tenant.id),
        eq(aegisIncidents.userId, context.user.id),
      )).orderBy(desc(aegisIncidents.createdAt)).limit(50),
    ])

    return NextResponse.json({
      mode: 'persisted-data',
      scope: { tenantId: context.tenant.id, role: context.tenant.role },
      data: { assets, events, incidents },
      limits: { perResource: 50 },
    }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ error: 'Persistent records are temporarily unavailable.' }, { status: 503 })
  }
}

export async function POST(request: Request) {
  const context = await getTenantContext().catch(() => null)
  if (!context) return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  if (!['owner', 'admin', 'analyst'].includes(context.tenant.role)) {
    return NextResponse.json({ error: 'Your workspace role cannot create records.' }, { status: 403 })
  }

  const maxBodyBytes = 16 * 1024
  const announcedLength = Number(request.headers.get('content-length') || 0)
  if (Number.isFinite(announcedLength) && announcedLength > maxBodyBytes) {
    return NextResponse.json({ error: 'Request body is too large.' }, {
      status: 413,
      headers: { 'Cache-Control': 'no-store' },
    })
  }

  const boundedBody = await readBoundedRequestBody(request, maxBodyBytes)
  if (!boundedBody.ok) {
    const tooLarge = boundedBody.reason === 'too-large'
    return NextResponse.json({
      error: tooLarge ? 'Request body is too large.' : 'Request body must be valid UTF-8 JSON.',
    }, {
      status: tooLarge ? 413 : 400,
      headers: { 'Cache-Control': 'no-store' },
    })
  }

  let body: unknown
  try {
    body = JSON.parse(boundedBody.text)
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, {
      status: 400,
      headers: { 'Cache-Control': 'no-store' },
    })
  }
  if (!isRecord(body)) return NextResponse.json({ error: 'A record object is required.' }, { status: 400 })

  const kind = body.kind
  const id = randomUUID()
  const correlationId = randomUUID()
  const actorId = context.user.id
  const tenantId = context.tenant.id
  const userId = context.user.id

  try {
    const created = await db.transaction(async (tx) => {
      let resourceType: string
      let action: string
      let record: Record<string, unknown>

      if (kind === 'asset') {
        const name = readBoundedText(body.name, 200)
        const assetType = readBoundedText(body.assetType, 80)
        const hostname = body.hostname === undefined || body.hostname === '' ? null : readBoundedText(body.hostname, 253)
        const status = body.status === undefined ? 'unknown' : body.status
        const criticality = body.criticality === undefined ? 'medium' : body.criticality
        if (!name || !assetType || (body.hostname !== undefined && body.hostname !== '' && !hostname)
          || !isOneOf(status, ['active', 'inactive', 'unknown'] as const)
          || !isOneOf(criticality, ['low', 'medium', 'high', 'critical'] as const)) {
          throw new Error('INVALID_ASSET')
        }
        const [row] = await tx.insert(aegisAssets).values({
          id, tenantId, userId, name, assetType, hostname, status, criticality,
        }).returning({
          id: aegisAssets.id, name: aegisAssets.name, assetType: aegisAssets.assetType,
          hostname: aegisAssets.hostname, status: aegisAssets.status,
          criticality: aegisAssets.criticality, createdAt: aegisAssets.createdAt,
        })
        record = row
        resourceType = 'asset'
        action = 'asset.create'
      } else if (kind === 'event') {
        const title = readBoundedText(body.title, 200)
        const description = readBoundedText(body.description, 2000)
        const category = readBoundedText(body.category, 100)
        const source = readBoundedText(body.source, 100)
        const occurredAt = readBoundedText(body.occurredAt, 64)
        const severity = body.severity
        const deduplicationKey = readBoundedText(body.deduplicationKey, 200) ?? randomUUID()
        if (!title || !description || !category || !source || !occurredAt || !hasExplicitTimezone(occurredAt)
          || !isOneOf(severity, ['low', 'medium', 'high', 'critical'] as const)
          || !Number.isFinite(Date.parse(occurredAt))) {
          throw new Error('INVALID_EVENT')
        }
        const [row] = await tx.insert(aegisSecurityEvents).values({
          id, tenantId, userId, correlationId, deduplicationKey, severity, category, source,
          title: redactSensitiveText(title),
          description: redactSensitiveText(description),
          occurredAt: new Date(occurredAt),
          redactedPayload: sanitizeEventMetadata(body.metadata),
        }).returning({
          id: aegisSecurityEvents.id, correlationId: aegisSecurityEvents.correlationId,
          severity: aegisSecurityEvents.severity, category: aegisSecurityEvents.category,
          source: aegisSecurityEvents.source, title: aegisSecurityEvents.title,
          description: aegisSecurityEvents.description, occurredAt: aegisSecurityEvents.occurredAt,
        })
        record = row
        resourceType = 'security_event'
        action = 'event.ingest'
      } else if (kind === 'incident') {
        const title = readBoundedText(body.title, 200)
        const description = readBoundedText(body.description, 2000)
        const severity = body.severity
        if (!title || !description || !isOneOf(severity, ['low', 'medium', 'high', 'critical'] as const)) {
          throw new Error('INVALID_INCIDENT')
        }
        const [row] = await tx.insert(aegisIncidents).values({
          id, tenantId, userId, title: redactSensitiveText(title),
          description: redactSensitiveText(description), severity, status: 'triage',
        }).returning({
          id: aegisIncidents.id, title: aegisIncidents.title,
          description: aegisIncidents.description, severity: aegisIncidents.severity,
          status: aegisIncidents.status, createdAt: aegisIncidents.createdAt,
        })
        record = row
        resourceType = 'incident'
        action = 'incident.create'
      } else {
        throw new Error('INVALID_KIND')
      }

      await tx.insert(aegisAuditRecords).values({
        id: randomUUID(), tenantId, userId, actorId, correlationId,
        action, resourceType, resourceId: id, outcome: 'success',
        metadata: { source: 'persisted-operations-workspace', record_kind: String(kind) },
      })
      return record
    })

    return NextResponse.json({ data: created, correlationId }, { status: 201, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message.startsWith('INVALID_')) {
      return NextResponse.json({ error: 'The supplied record is invalid. Check required fields, lengths and allowed values.' }, { status: 400 })
    }
    if (message.includes('aegis_security_events_tenant_id_deduplication_key_key')) {
      return NextResponse.json({ error: 'An event with this deduplication key already exists in this workspace.' }, { status: 409 })
    }
    return NextResponse.json({ error: 'The record could not be saved. Check the input and try again.' }, { status: 400 })
  }
}
