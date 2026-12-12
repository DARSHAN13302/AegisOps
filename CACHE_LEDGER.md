# Cache Ledger

## Purpose

The Cache Ledger is a tenant- and user-scoped PostgreSQL cache for small, non-sensitive, derived application data. It is separate from the audit ledger:
- Cache entries are mutable, expire automatically at read time, and may be deleted at any time.
- Audit records are durable records of important actions and are not deleted when cache entries expire.
- The Cache Ledger UI exposes metadata only; it never returns the cached JSON value.

## First workload

The initial read-through cache stores only dashboard summary counts in namespace `dashboard`, key `summary:v1`, with a 30-second TTL. The key is scoped by both tenant ID and user ID. A successful record creation invalidates this dashboard summary. The cache helper records hit/miss counts and last-access time and enforces a 64 KiB maximum serialized value size and a maximum one-hour TTL.

## Security boundaries

Never cache passwords, session cookies, auth tokens, API keys, provider secrets, raw security events, personal data, forensic evidence, or unredacted incident content. Cache only minimal derived values. Tenant and user scope are taken from the authenticated server-side context, never from browser-supplied identifiers. Cache administration is restricted to workspace owners and admins. Invalidation and expiry-purge actions write to the audit ledger.

## Lifecycle

Expired entries are treated as misses immediately, even before physical deletion. Workspace owners/admins can invalidate an entry or purge expired entries from the Cache Ledger screen. Automated scheduled cleanup is not yet configured; expired values remain stored until purged.

## Scaling

This initial implementation uses PostgreSQL as a persistent, TTL-aware cache ledger to avoid introducing an additional paid service. It is not a substitute for Redis/Valkey for high-throughput caching. At higher request rates, move the hot cache values to Redis/Valkey and retain PostgreSQL as the metadata/audit system. Do not claim a performance improvement until measured with production-like load tests.
