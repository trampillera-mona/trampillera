# TRAMPILLERA PAY LAB — isolated OpenReceive experiment

**Branch:** `feat/trampillera-pay-lab-openreceive`  
**Base:** `main`  
**Purpose:** validate an isolated checkout integration without changing the production portal.

## Safety boundary

- Separate entry point: `node pay-lab/server.js`; the existing portal start command and routes are unchanged.
- Testkit mode uses temporary in-memory orders only. It does not connect to PostgreSQL, create a schema, create invoices, connect to a wallet, or receive funds.
- Testkit orders are cleared whenever the service restarts; this is intentional for a disposable experiment.
- Live mode alone requires a dedicated PostgreSQL database URL and mounts the official `openReceiveExpress` adapter.
- Never point live mode at the production portal database. Use a separate database and schema.
- Every route except `/healthz` requires HTTP Basic Auth (username `lab`) and a private `PAY_LAB_ACCESS_KEY` of at least 24 characters.
- No wallet secret is committed or placed in browser code.
- Fixed server-side price; browser cannot set the amount.
- Testkit terminal state is `SIMULATED`, never `PAID`.
- In live mode, `PAID` is set only by OpenReceive's wallet-confirmed `onPaid` callback.
- No real wallet or payment is configured in this branch.

## Runtime

- Node.js 22+.
- OpenReceive packages pinned to 0.4.35.
- The Express adapter supplies its Node payment runtime.
- The checkout standalone element is served from the installed `@openreceive/elements` package.

## Isolated Render service

A separate Render service already exists:

- Service: `trampillera-pay-lab`
- Repository: `trampillera-mona/trampillera`
- Branch: `feat/trampillera-pay-lab-openreceive`
- Docker context: `app`
- Dedicated Dockerfile: `app/Dockerfile.pay-lab`
- Start command: `node pay-lab/server.js`
- Health check path: `/healthz`
- Region: Frankfurt
- Plan: Free
- Auto-deploy: disabled

Do not change or deploy the existing `trampillera` production service.

## Testkit environment (new service only)

| Key | Value |
| --- | --- |
| `PAY_LAB_MODE` | `testkit` |
| `PAY_LAB_AMOUNT_SATS` | `1000` |
| `PAY_LAB_ACCESS_KEY` | Private random secret, 24+ characters |
| `NODE_ENV` | `production` |

Do not set `DATABASE_URL`, `NWC_URI`, or any wallet secret in testkit mode. Testkit has no database dependency.

## Testkit expectations

1. Open the private lab with HTTP Basic Auth.
2. Create an order.
3. Confirm the page explicitly says no invoice and no wallet are connected.
4. Run the simulation control.
5. Confirm the order becomes `SIMULATED`, not `PAID`.
6. Confirm the terminal order cannot be simulated again.
7. Restart the service and confirm the temporary order is gone.

This checks the order-state safety boundary only. It does **not** test the real OpenReceive invoice or settlement flow.

## Live mode — separate approval required

Live mode is not enabled. Only after the testkit passes and wallet-provider onboarding requirements are independently verified:

- Set `PAY_LAB_MODE=live`.
- Supply a dedicated Render PostgreSQL database URL, never the production portal database.
- Add a receive-only `NWC_URI` as a Render secret.
- Keep the fixed amount low for the first real payment.
- OpenReceive creates invoices and confirms settlement from wallet history.
- Its `onPaid` callback changes the order to `PAID` exactly once.

Never put an NWC URI, seed phrase, private key, or wallet password in Git or chat. Stablecoin swaps, bank cards, refunds, and product delivery are out of scope.

## Verification status

- This is a draft feature branch and must not be merged into `main` yet.
- The Render service exists but its first deployment failed because required Pay Lab environment variables were not configured.
- No production database schema has been created by the testkit code.
- No real wallet is connected and no payment has been attempted.
- Automated checks must pass again on the latest branch commit before any deployment.
