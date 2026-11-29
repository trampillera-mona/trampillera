# TRAMPILLERA PAY LAB — isolated OpenReceive experiment

**Branch:** `feat/trampillera-pay-lab-openreceive`  
**Base:** `main`  
**Purpose:** validate an isolated checkout integration without changing the production portal.

## Safety boundary

- Separate entry point: `node pay-lab/server.js`; the existing portal start command and routes are unchanged.
- Dedicated PostgreSQL schema: `trampillera_pay_lab`. No portal tables or migration ledger are used.
- Every route except `/healthz` requires HTTP Basic Auth (username `lab`) and a private `PAY_LAB_ACCESS_KEY` of at least 24 characters.
- No wallet secret is committed or placed in browser code.
- Fixed server-side price; browser cannot set the amount.
- Testkit mode creates orders only. It does not create invoices, connect to a wallet, or receive funds. Its terminal state is `SIMULATED`, never `PAID`.
- Only live mode mounts the official `openReceiveExpress` adapter and creates OpenReceive's payment tables.
- In live mode, `PAID` is set only by OpenReceive's wallet-confirmed `onPaid` callback.
- No real wallet or payment is configured in this branch.

## Runtime

- Node.js 22+.
- PostgreSQL via `DATABASE_URL`.
- OpenReceive packages pinned to 0.4.35.
- The Express adapter supplies its Node payment runtime; the app does not directly depend on a fake-wallet contract.
- The checkout standalone element is served from the installed `@openreceive/elements` package.

## Isolated Render service — not yet created

If and only if CI and code review pass, create a **new** Render Web Service. Do not change the existing `trampillera` service.

- Repository: `trampillera-mona/trampillera`
- Branch: `feat/trampillera-pay-lab-openreceive`
- Root directory: `app`
- Runtime: Docker (`app/Dockerfile`)
- Start command override: `node pay-lab/server.js`
- Health check path: `/healthz`
- Region: Frankfurt

Testkit environment (new service only):

| Key | Value |
| --- | --- |
| `DATABASE_URL` | Existing Render PostgreSQL connection string, entered privately in Render |
| `PAY_LAB_MODE` | `testkit` |
| `PAY_LAB_SCHEMA` | `trampillera_pay_lab` |
| `PAY_LAB_AMOUNT_SATS` | `1000` |
| `PAY_LAB_ACCESS_KEY` | Private random secret, 24+ characters |
| `NODE_ENV` | `production` |

Do not set `NWC_URI` in testkit. The testkit does not need it. Do not paste credentials into chat or Git.

## Testkit expectations

1. Open the private lab with HTTP Basic Auth.
2. Create an order.
3. Confirm the page explicitly says no invoice and no wallet are connected.
4. Run the simulation control.
5. Confirm the order becomes `SIMULATED`, not `PAID`.
6. Confirm the terminal order cannot be simulated again.

This checks the order-state safety boundary only. It does **not** test the real OpenReceive invoice or settlement flow.

## Live mode — separate approval required

Only after the testkit and CI pass, and after independently verifying wallet-provider onboarding requirements:

- Set `PAY_LAB_MODE=live`.
- Add a receive-only `NWC_URI` as a Render secret.
- Keep the fixed amount low for the first real payment.
- OpenReceive creates invoices and confirms settlement from wallet history.
- Its `onPaid` callback changes the order to `PAID` exactly once.

Never put an NWC URI, seed phrase, private key, or wallet password in Git or chat. Stablecoin swaps, bank cards, refunds, and product delivery are out of scope.

## Verification status

- This is a draft feature branch and must not be merged into `main` yet.
- No Render service is created or deployed by this README.
- No database schema has been created by this branch alone.
- No real wallet is connected and no payment has been attempted.
- Automated checks still need to run on the updated commit.
