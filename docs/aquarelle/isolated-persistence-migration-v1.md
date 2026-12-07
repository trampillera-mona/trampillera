# AQUARELLE Isolated Persistence Migration v1

Status: PREPARED IN GIT — NOT APPLIED TO ANY DATABASE.

## Files

- `app/migrations/aquarelle/0001_registry_core.sql` creates the isolated `aquarelle` schema and eight registry tables.
- `app/tests/aquarelle-persistence-migration.test.js` checks structural and governance invariants without opening a database connection.
- `.github/workflows/aquarelle-persistence-contracts.yml` runs the contract test on GitHub Actions.

## Isolation boundary

This migration is intended only for a separately provisioned AQUARELLE PostgreSQL database. It is deliberately outside `app/migrations/` and is not imported by the shared application migration runner. It must not be run against `trampillera-db` or any shared TRAMPILLERA database.

The migration does not create a database, role, secret, connection pool, network route or Render resource. It does not connect to a database and is not wired into server startup.

## Tables

1. `model_registry` — schema-governed model record and independent review states.
2. `weight_artifacts` — artifact provenance, checksum, license and Hugging Face exclusion.
3. `compute_offers` — opt-in, identity, capacity and pricing evidence; dispatch is hard-disabled.
4. `benchmarks` — measured runtime/hardware/output validation evidence.
5. `generation_jobs` — idempotent job ledger; planned by default, no self-authorized spend or dispatch.
6. `production_assets` — opaque storage references, hashes, FFprobe/decode and rights/quality/continuity gates.
7. `registry_evidence` — evidence references and content digests.
8. `audit_events` — append-only-by-operational-policy event history.

## Important implementation notes

- JSONB payloads are storage envelopes, not substitutes for validating records against the JSON Schemas in `app/public/aquarelle/registry/` before writes.
- No provider credentials, tokens, private media or secret values belong in registry JSON.
- The application DB role for audit events should receive SELECT and INSERT only; do not grant UPDATE or DELETE.
- The SQL hard-disables dispatch and spend columns. A future authenticated approval design must be reviewed separately; this migration does not implement approval or execution.
- Production assets default to `quarantined`. The database check prevents `verified` unless storage reference, SHA-256, FFprobe, decode integrity, rights, quality and continuity conditions are satisfied.
- No PostgreSQL server was available to this GitHub-only test stage. CI validates migration structure and governance contracts; it does not claim PostgreSQL execution or syntax acceptance.

## Apply gate

Before any application, separately approve the dedicated database provider, plan, region, cost/expiry, backup policy and least-privilege role. Then perform SQL syntax/preflight against a disposable isolated database first. A further explicit approval is required before applying to the dedicated AQUARELLE database.

No Render deployment, database provisioning, secret change, migration execution or external generation is part of this PR.
