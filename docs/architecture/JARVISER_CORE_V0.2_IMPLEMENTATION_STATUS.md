# JARVISER Core v0.2 — implementation checkpoint

**Branch:** `feat/jarviser-core-v02-simulation-foundation`  
**Baseline:** `main` at `28adc6669beb3a6f7f2c622af2d8695c3ce07049`  
**Scope:** isolated foundation only; no production deployment.

## Implemented in this checkpoint

- Additive PostgreSQL migration `0005_jarviser_core.sql` creates the task, agent, attempt, artifact, verification, approval, and event ledgers.
- `app/jarviser-core.js` validates a bounded task contract, rejects non-simulation execution, enforces a capability allowlist, and defines explicit lifecycle transitions.
- Unit tests cover valid and invalid contracts, transition rules, and the initial execution policy.
- The app check/test scripts include the new core module and tests.

## Explicitly not enabled

- No worker, queue consumer, provider dispatch, or automatic task execution.
- No external side effects, publishing, messaging, account actions, or infrastructure changes.
- No public API routes or UI controls are connected in this checkpoint.
- No database migration has been run against Render or any other live database.
- No provider credentials or secrets are added to Git.

The database ledger is a durable schema foundation; it is not yet an operational queue. A task cannot be claimed as executed or verified by this checkpoint.

## Integration boundary

The existing authenticated Control Plane remains the intended integration point. API and UI wiring should follow a separate review after the public Qwen gateway PR #72 is resolved, to avoid overlapping edits to `app/server.js`.

## Verification required

1. GitHub Actions must pass the repository checks on this branch.
2. Review the migration against a disposable PostgreSQL schema.
3. Add admin-only API routes and read-only Task Desk UI.
4. Only after a separate approval, enable simulation worker execution with concurrency 1 and a maximum of 2 attempts.

**Status:** FOUNDATION IMPLEMENTED IN BRANCH — NOT INTEGRATED, NOT DEPLOYED, NOT PRODUCTION-VERIFIED.
