# Username availability feature

## Behaviour

- New accounts select a username between 3 and 30 characters.
- Allowed characters are letters, numbers, underscores and periods.
- Usernames cannot begin or end with a period, contain consecutive periods, or use reserved platform names.
- The server normalizes usernames using lowercase and trimming. Thus Darshan, DARSHAN and darshan map to the same canonical username.
- The sign-up form waits 450 ms after the user stops typing, validates locally, and then calls Better Auth's username-availability endpoint.
- Sign-in accepts either email or username.
- Existing accounts are not modified; users without a username can continue signing in with email.

## Data integrity

The username plugin checks the current Better Auth user table. A unique PostgreSQL index on public.user.username is the final authority and prevents duplicates even when concurrent clients both observe an available result. A browser availability result is only a point-in-time hint, not a reservation.

Migration 003 also creates the rateLimit table. Better Auth uses this table for shared, database-backed counters so limits do not reset independently in each serverless process.

## Abuse controls

The availability endpoint returns only a boolean and does not expose account profile information. It is limited to 12 requests per IP per 60 seconds. Sign-up and sign-in endpoints are limited to 5 requests per IP per 60 seconds. The availability endpoint is disabled on the production deployment while self-service registration is disabled there.

Before enabling public production registration, verify trusted client-IP extraction through the deployed reverse proxy, increase monitoring and abuse response, and assess whether username availability should remain externally visible. Any public checker necessarily discloses whether each queried name is available.

## Rollout

1. Back up the target database and apply backend/migrations/003_auth_username_availability.sql using the approved Neon migration workflow.
2. Deploy the feature branch to a non-production preview.
3. Verify new registration, duplicate detection, case-insensitive checks, username sign-in and legacy email sign-in.
4. Verify database uniqueness under concurrent registration attempts and confirm HTTP 429 behaviour.
5. Review the generated migration and CI results before merging. Do not merge or enable public production registration solely because the UI renders.
