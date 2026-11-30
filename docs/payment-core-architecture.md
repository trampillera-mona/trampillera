# TRAMPILLERA Payment Core — Foundation

This phase introduces four isolated server-side foundations.

1. **Payment Orchestrator:** validates and creates internal payment intents with idempotency. It does not yet create provider invoices or charges.
2. **Payment State Engine:** enforces an explicit transition graph. A transition to PAID is accepted only with a verifier-issued in-memory evidence object; caller-supplied booleans and administrative/reconciliation claims are rejected. The verified provider ID must also match the provider assigned to the locked payment intent.
3. **Webhook Gateway:** validates bounded event envelopes and hashes payloads. BTCPay uses a server-side HMAC-SHA256 verifier with `BTCPAY_WEBHOOK_SECRET` and the `BTCPay-Sig` header. LNbits and OpenNode remain fail-closed until their exact provider authentication contracts are implemented and tested. A successful verifier result is branded in-process and cannot be forged by constructing a matching JSON object.
4. **Reconciliation Engine:** scans open intents and records exceptions. Provider transaction lookup is not implemented, so the scanner never upgrades a payment to PAID.

## Storage

The additive migration creates payment_intents, append-only payment_events, payment_webhook_inbox, and payment_reconciliation_runs. Amounts are stored as integer minor units, not floating-point values.

Migration 0006 adds provider-scoped event identity to the payment event journal. Migration 0007 adds an opaque event-type field and lookup index to the webhook inbox. Existing migration files remain immutable.

## Public webhook receipt boundary

- POST /webhooks/payments/:providerId accepts raw JSON bodies up to 128 KiB before the normal JSON parser.
- The receiver derives a content-addressed delivery key from the SHA-256 payload hash. This avoids assuming an undocumented provider event-ID header; byte-identical deliveries from the same provider are deduplicated. This conservative key can also collapse two byte-identical legitimate notifications.
- The isolated `payment-core/webhook-receiver.js` service records only provider ID, derived delivery key, payload hash, signature result, inbox status and rejection code. Raw webhook bodies are not persisted in this phase.
- The receiver requires a JSON object and stores only its bounded root `type` value as opaque metadata; it does not interpret provider event semantics or extract invoice/order identifiers. Verified JSON deliveries enter the inbox as RECEIVED. Invalid JSON or invalid/unsupported signatures are recorded as REJECTED. Repeated deliveries return a duplicate indicator.
- The endpoint is a receipt/quarantine boundary only. It parses the JSON envelope and records an opaque type label, but does not associate events with payment intents, call transitionPayment, or change any payment state.
- BTCPay verification requires BTCPAY_WEBHOOK_SECRET. LNbits and OpenNode remain unimplemented and fail closed.

## Read-only transaction evidence contract

`payment-core/transaction-evidence.js` defines the provider-neutral boundary for a future lookup adapter. It accepts only normalized records containing a registered provider ID, external transaction ID, integer minor-unit amount, supported currency, bounded settlement status and optional observed timestamp.

The comparator requires an exact provider match, exact merchant order ID, exact positive safe-integer amount and supported currency. A missing provider-side or intent-side order reference is treated as unavailable evidence, not as a match claim. Only intents in PENDING, PROCESSING or UNKNOWN may reach comparison success; CREATED and terminal/refund/simulated states are rejected. Only the normalized provider status `SETTLED` can produce `READ_ONLY_MATCH`; pending, failed, refunded and unknown provider states remain exceptions.

The comparator remains pure and read-only: it does not query providers, persist transaction records, mutate payment intents, or call the state engine. Provider adapters now perform documented GET-only lookups. BTCPay invoice lookup maps exact order metadata, fiat minor units and BTC satoshis; invoice exception statuses fail closed. LNbits lookup maps the documented checking ID, satoshi amount and payment status, but its documented status response does not expose a structured merchant order reference, so a positive match is intentionally impossible until that correlation contract is available. OpenNode Development charge retrieval is implemented as a read-only request, but normalized evidence mapping remains blocked because the publicly readable reference does not expose a sufficiently detailed response schema. A read-only match is only a reconciliation candidate and still requires independently verified webhook evidence before a PAID transition.

## Safety boundary

- No invoices, charges, withdrawals, refunds or payouts are created.
- BTCPay webhook signatures are checked with a constant-time HMAC comparison; a missing secret or malformed/mismatched signature is rejected.
- LNbits and OpenNode webhook verification is intentionally unavailable and fails closed; no generic signature format is assumed.
- A verified webhook cannot settle an intent registered to a different provider.
- No payment is automatically marked PAID by reconciliation.
- SIMULATED cannot transition to PAID.
- Reconciliation reports missing provider lookup as an exception.
- Provider credentials remain in server environment secrets.
- Existing Commerce and PAY LAB data are not modified.

## Required next gates

1. Review and merge Provider Registry PR #82 first.
2. Complete LNbits and OpenNode webhook verification only after their exact provider contracts and signed test fixtures are confirmed.
3. Complete OpenNode response mapping only after a documented response schema and sandbox fixture are available.\n4. Add a structured LNbits merchant-order correlation contract before allowing a positive match.
4. Add provider invoice creation only after idempotency, expiry and response contracts are tested.
5. Connect a dedicated checkout and add end-to-end sandbox tests.
6. Complete security review before production credentials or payment operations are enabled.

## Protected Control Plane endpoints

All of these endpoints are mounted after the existing /api/control administrator guard:

- GET /api/control/payments — latest 100 intents.
- POST /api/control/payments/intents — create or idempotently reuse an internal intent.
- GET /api/control/payments/:paymentId/events — inspect the event journal.\n- GET /api/control/payments/:paymentId/provider-evidence — perform a read-only provider lookup using the stored provider reference and compare evidence; never changes payment state.
- POST /api/control/payments/:paymentId/transition — administrative non-PAID transitions only; the state machine rejects manual PAID.
- POST /api/control/payments/reconciliation/run — safe scan-only reconciliation.

The Control Plane includes a Payment Core desk for these operations. This is an administrative foundation, not a customer checkout and not a live payment service.


## Provider invoice lifecycle — first implementation gate

- Internal payment intents remain provider-independent. Creating an intent never sends a provider request.
- An explicit authenticated Control Plane action can create one BTCPay invoice for an eligible BTCPay intent.
- The adapter uses the Greenfield store-scoped invoice endpoint, integer minor-unit conversion (fiat 2 decimals; BTC 8 decimals), and the merchant order ID as invoice metadata.
- The returned invoice ID is stored as `payment_intents.provider_reference`; the checkout URL is retained in the separate invoice-attempt journal and returned only to the authenticated Control Plane.
- Invoice creation attempts are persisted before the outbound request. One attempt per payment intent is enforced. Repeated requests after success return the stored invoice; they do not create a second invoice.
- Network timeouts, 5xx responses, malformed responses, and persistence failures are treated as ambiguous outcomes. The attempt becomes `UNKNOWN` (or remains `CREATING` if the database is unavailable) and automatic retry is blocked to prevent duplicate invoices.
- Definitive preflight/authentication/permission/client rejections are recorded as `FAILED`; automatic retry is still disabled in this phase.
- A successful invoice creation moves the intent from `CREATED` to `PENDING`. It does not mark the payment as paid, initiate a transfer, or bypass webhook verification.
- LNbits and OpenNode invoice creation remain disabled until their exact create-invoice contracts and fixtures are independently verified.
- No provider credentials are added to source control. No outbound provider request occurs during tests or deployment.
