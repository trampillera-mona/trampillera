# TRAMPILLERA Payment Core — Foundation

This phase introduces four isolated server-side foundations.

1. **Payment Orchestrator:** validates and creates internal payment intents with idempotency. It does not yet create provider invoices or charges.
2. **Payment State Engine:** enforces an explicit transition graph. A transition to PAID is accepted only with a verifier-issued in-memory evidence object; caller-supplied booleans and administrative/reconciliation claims are rejected.
3. **Webhook Gateway:** validates bounded event envelopes and hashes payloads. Provider-specific signature verifiers are not enabled; unknown verification fails closed. A successful verifier result is branded in-process and cannot be forged by constructing a matching JSON object.
4. **Reconciliation Engine:** scans open intents and records exceptions. Provider transaction lookup is not implemented, so the scanner never upgrades a payment to PAID.

## Storage

The additive migration creates payment_intents, append-only payment_events, payment_webhook_inbox, and payment_reconciliation_runs. Amounts are stored as integer minor units, not floating-point values.

Migration 0006 adds provider-scoped event identity to the payment event journal. Existing migration files remain immutable.

## Safety boundary

- No invoices, charges, withdrawals, refunds or payouts are created.
- No webhook is treated as verified without a provider-specific verifier.
- No payment is automatically marked PAID by reconciliation.
- SIMULATED cannot transition to PAID.
- Reconciliation reports missing provider lookup as an exception.
- Provider credentials remain in server environment secrets.
- Existing Commerce and PAY LAB data are not modified.

## Required next gates

1. Review and merge Provider Registry PR #82 first.
2. Implement provider-specific signature verification against current official provider contracts.
3. Add read-only transaction lookup adapters.
4. Add provider invoice creation only after idempotency, expiry and response contracts are tested.
5. Connect a dedicated checkout and add end-to-end sandbox tests.
6. Complete security review before production credentials or payment operations are enabled.

## Protected Control Plane endpoints

All of these endpoints are mounted after the existing /api/control administrator guard:

- GET /api/control/payments — latest 100 intents.
- POST /api/control/payments/intents — create or idempotently reuse an internal intent.
- GET /api/control/payments/:paymentId/events — inspect the event journal.
- POST /api/control/payments/:paymentId/transition — administrative non-PAID transitions only; the state machine rejects manual PAID.
- POST /api/control/payments/reconciliation/run — safe scan-only reconciliation.

The Control Plane includes a Payment Core desk for these operations. This is an administrative foundation, not a customer checkout and not a live payment service.
