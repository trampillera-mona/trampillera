# TRAMPILLERA PAY LAB — Payment Core v0.2

**Status:** implementation plan / isolated development branch  
**Branch:** `feat/pay-lab-payment-core-v02`  
**Base:** `feat/trampillera-pay-lab-openreceive`  
**Deployment boundary:** dedicated `trampillera-pay-lab` Render service only

## 1. Current verified foundation

- PAY LAB is a separate Render Docker web service.
- The service is deployed from `feat/trampillera-pay-lab-openreceive`, using `app/Dockerfile.pay-lab`.
- Commerce Studio v0.1 is deployed in `testkit` mode.
- Test orders and the Commerce Studio ledger are synthetic and in-memory.
- The OpenReceive integration is present in the server code but is only mounted in explicit `live` mode.
- HTTP Basic Auth protects application routes; `/healthz` is the health-check exception.
- No real payment, invoice settlement, card processing, or production portal integration is claimed.

## 2. Product direction

The first real-payment rail to evaluate is **Bitcoin Lightning through OpenReceive and a receive-only NWC wallet connection**.

Out of scope for this phase:
- bank cards and acquiring;
- custodial wallet balances;
- stablecoin swaps or exchanges;
- sending funds, withdrawals, or wallet administration;
- any connection to the production portal database;
- any automatic transition to live mode.

Trust Wallet or Exodus wallet addresses are not substitutes for the NWC interface required by the current OpenReceive adapter. BTCPay Server remains a separately evaluated future option, not a dependency of this implementation.

## 3. Required payment lifecycle

The server is the authority for payment state. Browser UI, redirect, query string, and client-side callback must never mark an order as paid.

Target lifecycle:

`CREATED → INVOICE_PENDING → AWAITING_PAYMENT → PAID | EXPIRED | CANCELLED`

Rules:
- `PAID` is permitted only after verified provider-side settlement evidence for the exact order reference and expected amount.
- `SIMULATED` remains a test-only terminal state and is never equivalent to `PAID`.
- Provider timeouts and unknown outcomes remain pending until reconciled; they must not be treated as success or failure without evidence.
- Every provider callback/event must be authenticated or independently verified against the provider before state mutation.
- Duplicate callbacks must be idempotent.
- The expected amount, currency/asset, order reference, expiry, and product key are bound server-side before invoice creation.
- Refunds, payouts, and outgoing payments are excluded from the first live-payment phase.

## 4. Data and isolation requirements

Live mode requires a **dedicated PAY LAB database**, not the production portal database and not merely a different schema in the production database.

Before enabling live mode:
- create or identify a separately isolated database resource;
- verify its connection identity and access boundary;
- apply only PAY LAB migrations to that database;
- test order persistence, event persistence, expiry, idempotency, and restart recovery;
- ensure the database connection is unavailable to the main portal service.

If a separate database cannot be provisioned within the available free budget, keep PAY LAB in testkit mode. Do not work around this requirement by pointing live mode at the production database.

## 5. Secret and wallet handling

- `NWC_URI`, database URLs, access keys, and provider secrets belong only in Render Environment settings.
- Never commit secrets, wallet seed phrases, private keys, recovery phrases, or screenshots containing them.
- Never ask the user to paste a wallet secret into chat.
- Use a dedicated receive-only wallet connection with the minimum permissions required.
- Keep Basic Auth enabled during development and private verification.
- Do not enable `PAY_LAB_MODE=live` until the database, provider verification, and recovery checks have passed.

## 6. Implementation sequence

1. Add a persistent PAY LAB repository interface while preserving the current in-memory testkit adapter.
2. Add database migrations and integration tests against a disposable isolated test database.
3. Add a provider adapter boundary around OpenReceive invoice creation and settlement verification.
4. Add webhook/callback authenticity checks, idempotency keys, amount/reference matching, expiry, and reconciliation.
5. Add explicit operational health/readiness checks that do not disclose secrets.
6. Deploy only to the separate PAY LAB Render service in testkit mode first.
7. Run end-to-end tests with a fake provider before any wallet is connected.
8. Review the separate database and receive-only NWC configuration; live mode remains disabled until separately approved.

## 7. Implemented in the isolated branch

- `PaymentCore` owns order creation, expiry, lifecycle transitions, and the event journal.
- `MemoryPaymentRepository` supports the testkit without presenting volatile data as durable.
- `PostgresPaymentRepository` creates dedicated `payment_core_orders` and `payment_core_events` tables inside the configured PAY LAB schema.
- PAY LAB order creation writes through the payment core; the payment-core order table is the single source of truth for the live checkout price and authorization lookup.
- The OpenReceive `onPaid` hook records the provider settlement in the same settlement transaction, using the provider payment hash as an idempotency key.
- Settlement requires exact BTC amount matching; duplicate provider events are idempotent; provider payment hashes are not returned by the ledger read API.
- Testkit simulation transitions to `SIMULATED` only. It cannot transition to `PAID`.
- Protected read endpoints: `/api/payments/orders/:id` and `/api/payments/events`.

The core implementation and its unit tests are in `payment-core.js`, `payment-core.test.js`, and `payment-core.postgres.test.js`. PostgreSQL integration tests require a disposable database and are not considered passed until the CI database test has run.

## 7. Release and recovery rules

- Keep all payment work on this isolated branch until CI and code review pass.
- Do not merge payment-core changes into `main` merely to deploy PAY LAB.
- Do not change the `trampillera` production service, its environment variables, or its database.
- Keep Render auto-deploy disabled; use an explicit manual deploy after reviewing the exact commit.
- Record the deployed commit and preserve the previous known-good PAY LAB deploy as the rollback point.

**Release principle:** NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.  
**Current truth:** testkit remains deployed on the known-good PAY LAB commit. The new payment-core branch is under CI review; it has not been deployed to Render, and no live wallet or real payment mode is enabled.
