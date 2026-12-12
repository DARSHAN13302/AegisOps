import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  inet,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { desc, sql } from 'drizzle-orm'

const timestampTz = (name: string) =>
  timestamp(name, { withTimezone: true, mode: 'date' })

export const authUser = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  username: text('username'),
  displayUsername: text('displayUsername'),
  createdAt: timestampTz('createdAt').notNull().defaultNow(),
  updatedAt: timestampTz('updatedAt').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('user_username_unique_idx').on(table.username),
])

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestampTz('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestampTz('createdAt').notNull().defaultNow(),
  updatedAt: timestampTz('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => authUser.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => authUser.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestampTz('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestampTz('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestampTz('createdAt').notNull().defaultNow(),
  updatedAt: timestampTz('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestampTz('expiresAt').notNull(),
  createdAt: timestampTz('createdAt').defaultNow(),
  updatedAt: timestampTz('updatedAt').defaultNow(),
})

export const rateLimit = pgTable('rateLimit', {
  id: text('id').primaryKey(),
  key: text('key').notNull(),
  count: integer('count').notNull(),
  lastRequest: bigint('lastRequest', { mode: 'number' }).notNull(),
}, (table) => [
  uniqueIndex('rateLimit_key_unique_idx').on(table.key),
])

export const aegisCacheEntries = pgTable('aegis_cache_entries', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull(),
  userId: text('user_id').notNull(),
  namespace: text('namespace').notNull(),
  cacheKey: text('cache_key').notNull(),
  cacheValue: jsonb('cache_value').$type<unknown>().notNull(),
  version: integer('version').notNull().default(1),
  hitCount: integer('hit_count').notNull().default(0),
  missCount: integer('miss_count').notNull().default(1),
  cacheBytes: integer('cache_bytes').notNull().default(0),
  createdAt: timestampTz('created_at').notNull().defaultNow(),
  updatedAt: timestampTz('updated_at').notNull().defaultNow(),
  lastAccessedAt: timestampTz('last_accessed_at').notNull().defaultNow(),
  expiresAt: timestampTz('expires_at').notNull(),
}, (table) => [
  foreignKey({
    columns: [table.tenantId],
    foreignColumns: [aegisTenants.id],
    name: 'aegis_cache_entries_tenant_id_fkey',
  }).onDelete('cascade'),
  foreignKey({
    columns: [table.userId],
    foreignColumns: [authUser.id],
    name: 'aegis_cache_entries_user_id_fkey',
  }).onDelete('cascade'),
  uniqueIndex('aegis_cache_entries_scope_key_unique').on(
    table.tenantId, table.userId, table.namespace, table.cacheKey,
  ),
  index('aegis_cache_entries_expiry_idx').on(table.tenantId, table.userId, table.expiresAt),
  index('aegis_cache_entries_namespace_idx').on(table.tenantId, table.userId, table.namespace, desc(table.updatedAt)),
])

export const aegisTenants = pgTable('aegis_tenants', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  status: text('status').notNull().default('active'),
  createdAt: timestampTz('created_at').notNull().defaultNow(),
}, (table) => [
  check('aegis_tenants_status_check', sql`${table.status} in ('active', 'suspended')`),
])

export const aegisMemberships = pgTable('aegis_memberships', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull(),
  userId: text('user_id').notNull(),
  role: text('role').notNull(),
  createdAt: timestampTz('created_at').notNull().defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.tenantId],
    foreignColumns: [aegisTenants.id],
    name: 'aegis_memberships_tenant_id_fkey',
  }).onDelete('restrict'),
  foreignKey({
    columns: [table.userId],
    foreignColumns: [authUser.id],
    name: 'aegis_memberships_user_id_fkey',
  }).onDelete('restrict'),
  uniqueIndex('aegis_memberships_tenant_id_user_id_key').on(table.tenantId, table.userId),
  index('aegis_memberships_user_tenant_idx').on(table.userId, table.tenantId),
  check('aegis_memberships_role_check', sql`${table.role} in ('owner', 'admin', 'analyst', 'viewer')`),
])

export const aegisAssets = pgTable('aegis_assets', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull(),
  userId: text('user_id').notNull(),
  name: text('name').notNull(),
  assetType: text('asset_type').notNull(),
  hostname: text('hostname'),
  address: inet('address'),
  status: text('status').notNull().default('unknown'),
  criticality: text('criticality').notNull().default('medium'),
  attributes: jsonb('attributes').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestampTz('created_at').notNull().defaultNow(),
  updatedAt: timestampTz('updated_at').notNull().defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.tenantId],
    foreignColumns: [aegisTenants.id],
    name: 'aegis_assets_tenant_id_fkey',
  }).onDelete('restrict'),
  index('aegis_assets_tenant_created_idx').on(table.tenantId, desc(table.createdAt)),
  check('aegis_assets_status_check', sql`${table.status} in ('active', 'inactive', 'unknown')`),
  check('aegis_assets_criticality_check', sql`${table.criticality} in ('low', 'medium', 'high', 'critical')`),
])

export const aegisSecurityEvents = pgTable('aegis_security_events', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull(),
  userId: text('user_id').notNull(),
  correlationId: text('correlation_id').notNull(),
  deduplicationKey: text('deduplication_key').notNull(),
  severity: text('severity').notNull(),
  category: text('category').notNull(),
  source: text('source').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  occurredAt: timestampTz('occurred_at').notNull(),
  receivedAt: timestampTz('received_at').notNull().defaultNow(),
  redactedPayload: jsonb('redacted_payload').$type<Record<string, unknown>>().notNull().default({}),
  retentionUntil: timestampTz('retention_until'),
}, (table) => [
  foreignKey({
    columns: [table.tenantId],
    foreignColumns: [aegisTenants.id],
    name: 'aegis_events_tenant_id_fkey',
  }).onDelete('restrict'),
  uniqueIndex('aegis_security_events_tenant_id_deduplication_key_key').on(table.tenantId, table.deduplicationKey),
  index('aegis_events_tenant_time_idx').on(table.tenantId, desc(table.occurredAt)),
  check('aegis_security_events_severity_check', sql`${table.severity} in ('low', 'medium', 'high', 'critical')`),
])

export const aegisAlerts = pgTable('aegis_alerts', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull(),
  userId: text('user_id').notNull(),
  eventId: text('event_id'),
  deduplicationKey: text('deduplication_key').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  severity: text('severity').notNull(),
  status: text('status').notNull().default('active'),
  createdAt: timestampTz('created_at').notNull().defaultNow(),
  updatedAt: timestampTz('updated_at').notNull().defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.tenantId],
    foreignColumns: [aegisTenants.id],
    name: 'aegis_alerts_tenant_id_fkey',
  }).onDelete('restrict'),
  uniqueIndex('aegis_alerts_tenant_id_deduplication_key_key').on(table.tenantId, table.deduplicationKey),
  index('aegis_alerts_tenant_status_idx').on(table.tenantId, table.status, desc(table.createdAt)),
  check('aegis_alerts_severity_check', sql`${table.severity} in ('low', 'medium', 'high', 'critical')`),
  check('aegis_alerts_status_check', sql`${table.status} in ('active', 'acknowledged', 'resolved')`),
])

export const aegisIncidents = pgTable('aegis_incidents', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull(),
  userId: text('user_id').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  severity: text('severity').notNull(),
  status: text('status').notNull().default('triage'),
  createdAt: timestampTz('created_at').notNull().defaultNow(),
  updatedAt: timestampTz('updated_at').notNull().defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.tenantId],
    foreignColumns: [aegisTenants.id],
    name: 'aegis_incidents_tenant_id_fkey',
  }).onDelete('restrict'),
  index('aegis_incidents_tenant_status_idx').on(table.tenantId, table.status, desc(table.createdAt)),
  check('aegis_incidents_severity_check', sql`${table.severity} in ('low', 'medium', 'high', 'critical')`),
  check('aegis_incidents_status_check', sql`${table.status} in ('triage', 'investigation', 'containment_planned', 'recovery', 'closed')`),
])

export const aegisIntegrationStatus = pgTable('aegis_integration_status', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull(),
  userId: text('user_id').notNull(),
  provider: text('provider').notNull(),
  status: text('status').notNull().default('disconnected'),
  lastSyncAt: timestampTz('last_sync_at'),
  details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestampTz('updated_at').notNull().defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.tenantId],
    foreignColumns: [aegisTenants.id],
    name: 'aegis_integrations_tenant_id_fkey',
  }).onDelete('restrict'),
  uniqueIndex('aegis_integration_status_tenant_id_provider_key').on(table.tenantId, table.provider),
  check('aegis_integration_status_status_check', sql`${table.status} in ('disconnected', 'connected', 'degraded', 'error')`),
])

export const aegisAuditRecords = pgTable('aegis_audit_records', {
  id: text('id').primaryKey(),
  tenantId: text('tenant_id').notNull(),
  userId: text('user_id').notNull(),
  actorId: text('actor_id').notNull(),
  correlationId: text('correlation_id').notNull(),
  action: text('action').notNull(),
  resourceType: text('resource_type').notNull(),
  resourceId: text('resource_id'),
  outcome: text('outcome').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestampTz('created_at').notNull().defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.tenantId],
    foreignColumns: [aegisTenants.id],
    name: 'aegis_audit_tenant_id_fkey',
  }).onDelete('restrict'),
  index('aegis_audit_tenant_time_idx').on(table.tenantId, desc(table.createdAt)),
  check('aegis_audit_records_outcome_check', sql`${table.outcome} in ('success', 'denied', 'failure')`),
])
