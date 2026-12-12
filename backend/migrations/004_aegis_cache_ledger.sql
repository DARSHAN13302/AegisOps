-- AegisOps migration 004: tenant-scoped cache ledger.
-- Cache values are short-lived and disposable. Audit history remains in aegis_audit_records.
-- Apply before deploying the cache-ledger feature branch.

BEGIN;

CREATE TABLE IF NOT EXISTS public.aegis_cache_entries (
  id text PRIMARY KEY,
  tenant_id text NOT NULL,
  user_id text NOT NULL,
  namespace text NOT NULL,
  cache_key text NOT NULL,
  cache_value jsonb NOT NULL,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  hit_count integer NOT NULL DEFAULT 0 CHECK (hit_count >= 0),
  miss_count integer NOT NULL DEFAULT 1 CHECK (miss_count >= 0),
  cache_bytes integer NOT NULL DEFAULT 0 CHECK (cache_bytes >= 0 AND cache_bytes <= 65536),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_accessed_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  CONSTRAINT aegis_cache_entries_tenant_id_fkey
    FOREIGN KEY (tenant_id) REFERENCES public.aegis_tenants(id) ON DELETE CASCADE,
  CONSTRAINT aegis_cache_entries_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public."user"(id) ON DELETE CASCADE,
  CONSTRAINT aegis_cache_entries_expiry_check
    CHECK (expires_at > created_at),
  CONSTRAINT aegis_cache_entries_scope_key_unique
    UNIQUE (tenant_id, user_id, namespace, cache_key)
);

CREATE INDEX IF NOT EXISTS aegis_cache_entries_expiry_idx
  ON public.aegis_cache_entries (tenant_id, user_id, expires_at);

CREATE INDEX IF NOT EXISTS aegis_cache_entries_namespace_idx
  ON public.aegis_cache_entries (tenant_id, user_id, namespace, updated_at DESC);

COMMIT;
