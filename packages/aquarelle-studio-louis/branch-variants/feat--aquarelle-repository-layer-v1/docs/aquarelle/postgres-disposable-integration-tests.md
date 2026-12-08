# AQUARELLE Disposable PostgreSQL Integration Tests

Status: PASS — PostgreSQL 16 integration run completed successfully.

## Verified GitHub Actions run

- Run: https://github.com/trampillera-mona/trampillera/actions/runs/47886304033
- Tested code commit: `5654e7951ba526e680a42b0643ab787bb9677382`
- PostgreSQL image: `postgres:16-alpine` (server reported PostgreSQL 16.16)
- Result: 6 tests passed, 0 failed.
- The later commit in this PR updates this documentation only; the tested migration, adapter, test file and package command are unchanged.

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

## What the passing run proves

The migration executes on PostgreSQL 16 and the tested constraints/preflight behave against a real PostgreSQL server in an isolated CI container.

It does not prove Render connectivity, production backup/restore, security configuration of a future hosted database, application-level repository behavior, or permission separation for production roles.

## Next gate

The next independent decision is whether to provision a dedicated AQUARELLE database. That decision requires a separate explicit approval after reviewing provider, plan, region, cost/expiry, backups and least-privilege role. No persistent database should be provisioned or configured automatically.
