# TRAMPILLERA OPEN COMPUTE EXCHANGE — Broker v0.1

An isolated Node.js prototype for global compute discovery and policy-aware dry-run scheduling.

## Safety boundary

- Observation and dry-run only.
- No provider API calls, credentials, job dispatch, payment, or resource provisioning.
- Spend limit is zero; dispatch is disabled.
- Provider registry entries are discovery leads, not claims of live capacity or verified pricing.
- Every offer must pass all hard filters: explicit opt-in, allowed region, capability match, data-class compatibility, isolation attestation, known price, fresh heartbeat, and verified provider identity.
- No personal, confidential, copyrighted, or otherwise restricted material should be submitted to untrusted nodes.

## Run

Requires Node.js 22+.

```sh
npm test
npm start
```

Open `http://localhost:8787`.

## API

- `GET /health` — service and safety mode.
- `GET /api/registry` — provider discovery registry.
- `POST /api/dry-run` — evaluate supplied task and offer records; never dispatch.

## Not implemented

Live provider adapters, authenticated provider inventory, regional price discovery, persistent offer/job database, worker agent, artifact transfer, billing, and production deployment. These require separate review and explicit approval.
