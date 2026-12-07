# AQUARELLE Repository Layer v1

Status: implementation draft; runtime verification pending.

## Scope
- Maps the eight isolated registry tables to named repository collections.
- Supports parameterized lookup, bounded listing, inserts, updates and explicit transactions.
- Uses strict table/column allowlists; user values are always SQL parameters.
- Requires the caller to attest that the read-only database identity preflight succeeded before constructing the repository.

## Safety boundaries
- No delete API, schema migration, pool creation, startup wiring, automatic connection, provider dispatch, paid spend, asset upload or external side effect.
- Does not grant authority to bypass database constraints.
- No shared `DATABASE_URL` fallback; pool configuration remains in the separate PostgreSQL adapter.
- Hugging Face exclusions, dispatch/spend denial and asset quarantine remain enforced by the database migration.
- The repository is not imported by application startup and is not yet used by production routes.

## API
- `createAquarelleRepository({ pool, databaseVerified: true })`
- `findById(collection, id)`
- `list(collection, { limit, orderBy, direction })` (limit 1–200)
- `create(collection, values)`
- `update(collection, id, values)`
- `withTransaction(async tx => ...)`

Collections: `models`, `artifacts`, `computeOffers`, `benchmarks`, `jobs`, `assets`, `evidence`, `auditEvents`.

## Verification plan
The Node test file uses an injected fake pool to verify parameterization, allowlists, transaction rollback/commit and the preflight gate. These tests are intended to run on an isolated Render test service after separate explicit approval. No runtime test is claimed by this commit.
