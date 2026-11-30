# TRAMPILLERA PAY LAB — independent commerce experiment

**Current work branch:** `feat/pay-lab-commerce-studio-v01`  
**Foundation:** isolated OpenReceive experiment on `feat/trampillera-pay-lab-openreceive`  
**Purpose:** test commerce UX, order lifecycles, mock payment outcomes, and integration adapters without changing the public portal.

## Isolation boundary

- PAY LAB runs as a separate Render service and uses a dedicated Dockerfile and entry point.
- The production portal start command, Dockerfile, routes, and database are not part of this experiment.
- The Commerce Studio API is available only when `PAY_LAB_MODE=testkit`.
- Testkit and Commerce Studio use in-memory synthetic state. A process restart clears orders and events.
- Commerce Studio does not create invoices, connect to wallets, call payment providers, or represent real funds.
- The word `COMPLETED` in the simulator is a synthetic scenario result, not a payment settlement.
- HTTP Basic Auth protects all routes except `/healthz`; credentials remain in Render environment variables.
- No production credentials, wallet seeds, private keys, or NWC secrets belong in Git or the browser.

## Commerce Studio v0.1

Open the studio from the Pay Lab home page or directly at `/studio`.

Included capabilities:

- Synthetic one-item cart and fixed test amount.
- Checkout lifecycle: `CREATED` → `CHECKOUT_INITIALIZED` → `PAYMENT_SUBMITTED`.
- Mock payment method selection (`MOCK_CARD`).
- Scenarios: approved, declined, pending, cancel, and refund.
- Pending transactions can later resolve to approved or declined.
- Fake transaction ledger with ordered event history.
- Same-origin studio JavaScript asset compatible with the service Content Security Policy.
- Six analytics counters for orders, completed, failed, pending, cancelled, and refunded states.
- Reset of the in-memory synthetic ledger.

API routes (Basic Auth required):

- `GET /api/lab/state`
- `POST /api/lab/orders`
- `POST /api/lab/orders/:id/initialize`
- `POST /api/lab/orders/:id/submit`
- `POST /api/lab/orders/:id/scenario`
- `POST /api/lab/reset`

These routes are hidden outside testkit mode. The simulator is intentionally in-memory and is not a persistent transaction ledger.

## OpenReceive adapter

OpenReceive remains a separate future integration adapter. The existing adapter code is not enabled by the Commerce Studio. Live mode requires a separately approved integration review, a dedicated non-production database, and a receive-only wallet connection. No such live configuration is part of v0.1.

Never point live mode at the production portal database. A schema name alone is not sufficient isolation; future work must enforce a separate database identity and test the adapter with a fake wallet before any live configuration is considered.

## Render service

- Service: `trampillera-pay-lab`
- URL: https://trampillera-pay-lab.onrender.com
- Dashboard: https://dashboard.render.com/web/srv-dc6b60k9v7es73da98c0
- Region: Frankfurt; plan: Free
- Auto-deploy: disabled
- Docker context: `app`
- Dedicated Dockerfile: `app/Dockerfile.pay-lab`
- Health check: `/healthz`

The deployed service currently remains on the earlier OpenReceive foundation branch until a separate manual deployment is approved. Creating or updating this GitHub branch does not deploy it.

This is a dependent change set. Its pull request targets the OpenReceive foundation branch; the foundation verification workflow explicitly includes that branch as a pull-request target.

## Verification boundaries

- The earlier TESTKIT checkout flow was manually exercised: order creation and simulation to `SIMULATED`.
- That test did not exercise real payment settlement.
- Commerce Studio v0.1 has automated engine tests for lifecycle transitions and reset behavior.
- The foundation verification workflow builds `app/Dockerfile.pay-lab` with Docker using `app` as the build context; this validates the isolated image build without deploying it.
- CI must pass on this branch before any Render deployment.
- No production service or production database is to be changed.
