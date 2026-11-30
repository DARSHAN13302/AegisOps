-- AegisOps migration 002: tenant and membership integrity.
-- This migration is for version control and fresh installations.
-- Already applied and validated in the current Neon database.

BEGIN;

ALTER TABLE public.aegis_memberships
ADD CONSTRAINT aegis_memberships_tenant_id_fkey
FOREIGN KEY (tenant_id) REFERENCES public.aegis_tenants(id)
ON DELETE RESTRICT NOT VALID;

ALTER TABLE public.aegis_memberships
ADD CONSTRAINT aegis_memberships_user_id_fkey
FOREIGN KEY (user_id) REFERENCES public."user"(id)
ON DELETE RESTRICT NOT VALID;

ALTER TABLE public.aegis_assets
ADD CONSTRAINT aegis_assets_tenant_id_fkey
FOREIGN KEY (tenant_id) REFERENCES public.aegis_tenants(id)
ON DELETE RESTRICT NOT VALID;

ALTER TABLE public.aegis_security_events
ADD CONSTRAINT aegis_events_tenant_id_fkey
FOREIGN KEY (tenant_id) REFERENCES public.aegis_tenants(id)
ON DELETE RESTRICT NOT VALID;

ALTER TABLE public.aegis_alerts
ADD CONSTRAINT aegis_alerts_tenant_id_fkey
FOREIGN KEY (tenant_id) REFERENCES public.aegis_tenants(id)
ON DELETE RESTRICT NOT VALID;

ALTER TABLE public.aegis_incidents
ADD CONSTRAINT aegis_incidents_tenant_id_fkey
FOREIGN KEY (tenant_id) REFERENCES public.aegis_tenants(id)
ON DELETE RESTRICT NOT VALID;

ALTER TABLE public.aegis_integration_status
ADD CONSTRAINT aegis_integrations_tenant_id_fkey
FOREIGN KEY (tenant_id) REFERENCES public.aegis_tenants(id)
ON DELETE RESTRICT NOT VALID;

ALTER TABLE public.aegis_audit_records
ADD CONSTRAINT aegis_audit_tenant_id_fkey
FOREIGN KEY (tenant_id) REFERENCES public.aegis_tenants(id)
ON DELETE RESTRICT NOT VALID;

ALTER TABLE public.aegis_memberships
VALIDATE CONSTRAINT aegis_memberships_tenant_id_fkey;
ALTER TABLE public.aegis_memberships
VALIDATE CONSTRAINT aegis_memberships_user_id_fkey;
ALTER TABLE public.aegis_assets
VALIDATE CONSTRAINT aegis_assets_tenant_id_fkey;
ALTER TABLE public.aegis_security_events
VALIDATE CONSTRAINT aegis_events_tenant_id_fkey;
ALTER TABLE public.aegis_alerts
VALIDATE CONSTRAINT aegis_alerts_tenant_id_fkey;
ALTER TABLE public.aegis_incidents
VALIDATE CONSTRAINT aegis_incidents_tenant_id_fkey;
ALTER TABLE public.aegis_integration_status
VALIDATE CONSTRAINT aegis_integrations_tenant_id_fkey;
ALTER TABLE public.aegis_audit_records
VALIDATE CONSTRAINT aegis_audit_tenant_id_fkey;

COMMIT;
