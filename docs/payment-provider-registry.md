# Payment Provider Registry — Test Phase

The server-side registry exposes read-only connection checks for BTCPay Server, LNbits and OpenNode.

## Server environment variables

Configure credentials only in the Render service environment. Never commit credential values to GitHub.

| Provider | Required server variables | Test operation |
| --- | --- | --- |
| BTCPay Server | `BTCPAY_SERVER_URL`, `BTCPAY_API_KEY`, `BTCPAY_STORE_ID` | Health, server information and configured Store read |
| LNbits | `LNBITS_BASE_URL`, `LNBITS_INVOICE_KEY` | Wallet read using the Invoice Key |
| OpenNode | `OPENNODE_ENVIRONMENT=development`, `OPENNODE_DEVELOPMENT_API_KEY` | Development API account-balance read |

Use least-privilege credentials. For LNbits, use the wallet Invoice Key, not the Admin Key. For BTCPay, use a restricted API key scoped to the intended Store and the read permissions required by the endpoints.

OpenNode is deliberately restricted to its Development API during this phase. Production credentials and the production API are not enabled by this test adapter.

## Admin API

- `GET /api/control/payment-providers` — provider catalogue, configuration presence and last recorded check.
- `POST /api/control/payment-providers/:providerId/test` — performs a real, read-only request to the configured provider API.

Both routes are behind the existing administrator authentication and authorization middleware. The API never returns credential values. A test attempt is written to the existing audit log with sanitized metadata only.

## State semantics

- `NOT_CONFIGURED` — required server-side variables are absent; no outbound provider request is made.
- `NOT_TESTED` — credentials are present, but no successful or failed check has been recorded.
- `TEST_CONNECTED` — the provider returned a valid response to the adapter's read-only checks.
- `TEST_FAILED` — a real outbound check was attempted and failed.

These states describe API connectivity only. They do not indicate invoice creation, payment receipt, settlement, refund, webhook verification, or merchant readiness.

## Explicit exclusions

This phase does not create invoices or charges, initiate withdrawals, issue refunds, register webhooks, or change payment status. No mock provider response is used by the runtime connection checks. Adapter unit tests use local stub responses only to verify request construction and response validation; they are not evidence of a live provider connection.

## Next phase

After real test credentials have been added as Render environment secrets and each test connection has been verified, implement production credential separation, webhook signature verification, idempotent event ingestion and server-side payment-state reconciliation. Do not enable production payment operations before that review.
