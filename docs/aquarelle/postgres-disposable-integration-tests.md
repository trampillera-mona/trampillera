# AQUARELLE Disposable PostgreSQL Integration Tests

Status: IMPLEMENTED IN GIT — awaiting GitHub Actions execution.

## What CI does

- Starts a fresh PostgreSQL 16 service container for one GitHub Actions job.
- Uses a test-only database named `aquarelle` and a test-only credential.
- Installs the repository's runtime dependencies.
- Applies `app/migrations/aquarelle/0001_registry_core.sql` to that disposable database from the integration test.
- Uses the real `pg.Pool` adapter and executes the read-only database/schema identity preflight.
- Checks the eight expected tables and exercises database-level rejection rules for dispatch, spend, Hugging Face artifact URLs and premature asset verification.
- The service container is scoped to the CI job; it is not a persistent database or application environment.

## Safety boundaries

- No Render service, environment variable, secret, database or deployment is changed.
- No shared TRAMPILLERA database is referenced.
- No production database URL or credential is used.
- No application startup wiring, route integration, generation dispatch, provider calls, paid spend or media upload is added.
- The CI password is disposable test data, not a production secret.
- The migration remains outside the shared application migration runner.

## What a passing run proves

A passing integration run proves that the current migration executes on PostgreSQL 16 and that the tested constraints/preflight behave against a real PostgreSQL server in an isolated CI container.

It does not prove Render connectivity, production backup/restore, security configuration of a future hosted database, application-level repository behavior, or permission separation for production roles.

## Next gate

After this CI result is reviewed, the next independent decision is whether to provision a dedicated AQUARELLE database. That decision requires a separate explicit approval after reviewing provider, plan, region, cost/expiry, backups and least-privilege role. No persistent database should be provisioned or configured automatically.
