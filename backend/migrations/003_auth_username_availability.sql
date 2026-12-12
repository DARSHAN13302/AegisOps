-- AegisOps migration 003: Better Auth usernames and shared rate-limit storage.
-- Apply this migration before deploying the username-enabled application code.
-- Existing accounts remain valid; username fields are nullable for backward compatibility.

BEGIN;

ALTER TABLE public."user"
  ADD COLUMN IF NOT EXISTS "username" text,
  ADD COLUMN IF NOT EXISTS "displayUsername" text;

-- Canonical lowercase usernames are unique, including concurrent registrations.
CREATE UNIQUE INDEX IF NOT EXISTS user_username_unique_idx
  ON public."user" ("username");

-- Better Auth uses this table when rateLimit.storage is set to "database".
CREATE TABLE IF NOT EXISTS public."rateLimit" (
  "id" text PRIMARY KEY,
  "key" text NOT NULL,
  "count" integer NOT NULL,
  "lastRequest" bigint NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS rateLimit_key_unique_idx
  ON public."rateLimit" ("key");

COMMIT;
