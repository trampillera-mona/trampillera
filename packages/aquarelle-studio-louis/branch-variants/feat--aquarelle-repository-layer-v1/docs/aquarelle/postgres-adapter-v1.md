# AQUARELLE PostgreSQL Adapter v1

Status: CODE PREPARED — NO DATABASE CONNECTION OR DEPLOYMENT.

## Files
- `app/aquarelle/postgres-adapter.js` creates a bounded, lazy `pg.Pool` and exposes an explicit read-only identity preflight.
- `app/tests/aquarelle-postgres-adapter.test.js` uses a fake pool; it does not connect to PostgreSQL.
- `.github/workflows/aquarelle-postgres-adapter.yml` runs the adapter contract tests.

## Fail-closed connection rules
1. `AQUARELLE_PERSISTENCE_ENABLED=true` is mandatory.
2. Only `AQUARELLE_DATABASE_URL` is accepted. No fallback to `DATABASE_URL`, `PG* ` variables, or shared app configuration exists.
3. URL scheme must be PostgreSQL and database path must be exactly `/aquarelle`.
4. Host, username and password must be present.
5. Pool maximum is three connections with bounded connection/idle timeouts.
6. The adapter does not connect on import, run migrations, create tables, or enable generation dispatch.
7. `verifyAquarelleDatabase(pool)` is a separate explicit read-only preflight. It verifies both current database identity and presence of the `aquarelle` schema before any future repository operations.

## Not included
- No Render environment variable or service changes.
- No database provisioning, credentials, SQL execution, migration runner or automatic startup wiring.
- No provider dispatch, spending, media upload or model inference.
- No test claims of live PostgreSQL compatibility; tests use dependency injection and a fake pool.

## Future apply gate
Only after a separately provisioned dedicated AQUARELLE PostgreSQL database is approved, configure its URL and opt-in flag in a controlled environment, execute the identity preflight, and separately approve applying the migration. Do not use the shared TRAMPILLERA database.
