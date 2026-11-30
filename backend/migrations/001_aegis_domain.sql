-- AegisOps domain schema v1. Better Auth tables are owned by the Next.js auth layer.
-- Apply domain DDL through the connected Neon migration workflow before deploying FastAPI.

CREATE TABLE IF NOT EXISTS aegis_tenants (
  id text PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS aegis_memberships (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  user_id text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'analyst', 'viewer')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id)
);
CREATE INDEX IF NOT EXISTS aegis_memberships_user_tenant_idx ON aegis_memberships (user_id, tenant_id);

CREATE TABLE IF NOT EXISTS aegis_assets (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  user_id text NOT NULL,
  name text NOT NULL,
  asset_type text NOT NULL,
  hostname text,
  address inet,
  status text NOT NULL DEFAULT 'unknown' CHECK (status IN ('active', 'inactive', 'unknown')),
  criticality text NOT NULL DEFAULT 'medium' CHECK (criticality IN ('low', 'medium', 'high', 'critical')),
  attributes jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS aegis_assets_tenant_created_idx ON aegis_assets (tenant_id, created_at DESC);

CREATE TABLE IF NOT EXISTS aegis_security_events (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  user_id text NOT NULL,
  correlation_id text NOT NULL,
  deduplication_key text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  category text NOT NULL,
  source text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  occurred_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  redacted_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  retention_until timestamptz,
  UNIQUE (tenant_id, deduplication_key)
);
CREATE INDEX IF NOT EXISTS aegis_events_tenant_time_idx ON aegis_security_events (tenant_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS aegis_alerts (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  user_id text NOT NULL,
  event_id text,
  deduplication_key text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'acknowledged', 'resolved')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, deduplication_key)
);
CREATE INDEX IF NOT EXISTS aegis_alerts_tenant_status_idx ON aegis_alerts (tenant_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS aegis_incidents (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  user_id text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  status text NOT NULL DEFAULT 'triage' CHECK (status IN ('triage', 'investigation', 'containment_planned', 'recovery', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS aegis_incidents_tenant_status_idx ON aegis_incidents (tenant_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS aegis_integration_status (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  user_id text NOT NULL,
  provider text NOT NULL,
  status text NOT NULL DEFAULT 'disconnected' CHECK (status IN ('disconnected', 'connected', 'degraded', 'error')),
  last_sync_at timestamptz,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, provider)
);

CREATE TABLE IF NOT EXISTS aegis_audit_records (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  user_id text NOT NULL,
  actor_id text NOT NULL,
  correlation_id text NOT NULL,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  outcome text NOT NULL CHECK (outcome IN ('success', 'denied', 'failure')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS aegis_audit_tenant_time_idx ON aegis_audit_records (tenant_id, created_at DESC);
