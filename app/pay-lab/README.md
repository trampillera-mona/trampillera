# TRAMPILLERA PAY LAB — OpenReceive isolation checkpoint

**Branch:** `feat/trampillera-pay-lab-openreceive`  
**Base:** `main`  
**Purpose:** prove the OpenReceive checkout and settlement flow without changing the live portal.

## Isolation and safety

- The lab is a separate entry point: `node pay-lab/server.js`.
- The existing `node server.js` start command and portal routes are unchanged.
- It uses a dedicated PostgreSQL schema, default `trampillera_pay_lab`, not the portal's existing tables or migration ledger.
- No live wallet credential is stored in Git.
- The default mode is deliberately `disabled`; the service refuses to start unless `PAY_LAB_MODE=testkit` or `live` is explicitly set.
- Testkit mode uses a fake wallet. It creates displayable test invoices and a simulation-only settlement control; it never connects to a real wallet or moves funds.
- The simulation settlement endpoint is registered only in testkit mode and does not exist in live mode.
- Both testkit and live modes require a private `PAY_LAB_ACCESS_KEY` (24+ characters). Every route except `/healthz` is protected by HTTP Basic authentication (username `lab`); set the key only as a Render secret. It is never written to the repository. Live mode additionally requires a receive-only `NWC_URI`.
- The checkout amount is fixed server-side. The browser cannot submit or alter the amount.
- The order reference is a random 192-bit bearer token and expires after 24 hours.
- The OpenReceive credential must be receive-only. Never use a wallet connection that advertises spending methods, and never put its NWC code in browser code or Git.

## Runtime requirements

- Node.js 22 or newer.
- PostgreSQL connection in `DATABASE_URL`.
- Packages pinned to OpenReceive 0.4.35.
- No separate OpenReceive server, Redis, worker, cron job, or persistent application disk is required for the initial test. Payment state is stored in PostgreSQL; the wallet itself must be online to create and receive Lightning invoices.

## Render preview service — testkit only

Create a **new** Render Web Service; do not change the existing `trampillera` service.

- Repository: `trampillera-mona/trampillera`
- Branch: `feat/trampillera-pay-lab-openreceive`
- Root directory: `app`
- Runtime: Docker (existing `app/Dockerfile`)
- Start command override: `node pay-lab/server.js`
- Health check path: `/healthz`
- Region: Frankfurt, same region as the existing PostgreSQL database
- Instance: Free, if available in the workspace

Set these environment variables in the new service only:

| Key | Value |
| --- | --- |
| `DATABASE_URL` | Existing Render PostgreSQL connection string; set privately in Render |
| `PAY_LAB_MODE` | `testkit` |
| `PAY_LAB_SCHEMA` | `trampillera_pay_lab` |
| `PAY_LAB_AMOUNT_SATS` | `1000` |
| `PAY_LAB_ACCESS_KEY` | A private random secret of at least 24 characters; store only in Render |
| `NODE_ENV` | `production` |

Do not copy `NWC_URI` into testkit mode. Do not change the production service's environment variables or start command. Set `PAY_LAB_ACCESS_KEY` before opening the service; use browser Basic Auth username `lab` and that secret as the password.

## Test procedure

1. Open the new lab service URL.
2. Create a payment test order.
3. Confirm the OpenReceive checkout displays the Lightning payment method and test invoice.
4. Press **Simulate confirmed test payment**.
5. Confirm the order changes to `PAID` after the checkout's status poll.
6. Confirm that the same order cannot be fulfilled a second time.

The fake invoice is not payable by a real wallet. The simulation button is not evidence of a real payment; it only tests OpenReceive's settlement path against the documented fake-wallet contract.

## Live-wallet test — separate approval required

Only after the testkit checks pass:

1. Select a wallet provider and verify its account/onboarding requirements independently.
2. Create a receive-only NWC connection in that wallet.
3. Add `NWC_URI` as a secret in the **new lab service only**. Never paste the value into chat or Git.
4. Set `PAY_LAB_MODE=live` and create a unique `PAY_LAB_ACCESS_KEY` (at least 24 characters) in Render.
5. Keep `PAY_LAB_AMOUNT_SATS` low for the first real test.
6. Verify one real invoice and payment end-to-end before considering any product integration.

Live mode accepts Bitcoin Lightning only in this first checkpoint. Stablecoin swaps, bank cards, customer accounts, refunds and product delivery are intentionally out of scope.

## Verification status

- Code and configuration are isolated on a feature branch.
- Automated tests cover fake-wallet invoice creation and settlement evidence.
- No Render service has been created or deployed by this checkpoint.
- No database schema has been created yet; it is created only when the separate lab service starts.
- No real wallet has been connected and no real payment has been made.
- Do not merge this branch into `main` until CI and the isolated Render test are reviewed.
