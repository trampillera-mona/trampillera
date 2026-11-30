# Payment Provider Transaction Lookup Contracts

## Purpose

This document defines the evidence required before implementing read-only transaction lookup for BTCPay Server, LNbits or OpenNode.

It is a contract checklist, not an implementation. No endpoint path, response field, settlement meaning or authentication rule is inferred here. Provider adapters must remain read-only until the exact contract is confirmed with provider documentation and reproducible sandbox fixtures.

## Current implementation boundary

| Provider | Existing adapter capability | Transaction lookup |
|---|---|---|
| BTCPay Server | Health, server information, store check and invoice GET by stored invoice ID | Implemented; fiat/BTC normalization and exact metadata order reference |
| LNbits | Wallet check and payment-status GET by stored checking ID | Implemented; satoshi evidence only, no merchant order reference in documented response |
| OpenNode | Development API balance check and charge GET by stored charge ID | Read-only GET implemented; normalized response mapping blocked pending schema/fixture; production disabled |

Connectivity success is not transaction evidence. A balance response, server-info response or wallet response must never be treated as proof that a merchant order was paid.

## Required contract record

Complete every field for a provider before writing its lookup adapter:

1. **Provider and API environment**
   - Provider ID and supported server/API versions.
   - Exact sandbox/development base URL and production policy.
   - Documentation version or dated reference used to establish the contract.
2. **Request**
   - Exact HTTP method and endpoint path.
   - Required path/query parameters and pagination rules.
   - Exact authentication header or signing procedure.
   - Required permissions/scopes and least-privilege recommendation.
   - Request timeout, rate limits and retry guidance.
3. **Response identity**
   - Exact external transaction/invoice identifier field.
   - Exact merchant order reference field, if supported.
   - Whether the order reference is merchant-controlled, immutable and unique.
   - Whether the response is a single transaction or an aggregate invoice/payment object.
4. **Money representation**
   - Exact amount field and whether it is integer minor units, decimal major units or another representation.
   - Currency field and supported currency format.
   - Rules for fees, partial payments, overpayments and multiple payment attempts.
   - No floating-point conversion may be used for matching.
5. **Settlement semantics**
   - Exact provider status values and their documented meanings.
   - Which status, if any, means funds are settled rather than merely detected, confirmed or pending.
   - Confirmation/finality rules, reorg behavior and reversal/refund semantics.
   - Unknown or undocumented statuses must normalize to UNKNOWN and never match.
6. **Time and pagination**
   - Timestamp field, timezone and precision.
   - Cursor/page behavior and maximum page size.
   - Ordering guarantees and consistency delay after a payment event.
7. **Errors and operational behavior**
   - Authentication, permission, not-found, rate-limit and server-error responses.
   - Retryable versus permanent errors.
   - Safe handling of timeouts and ambiguous responses.
8. **Fixtures**
   - Sanitized successful settled transaction.
   - Pending/unconfirmed transaction.
   - Failed, expired, refunded or reversed transaction where supported.
   - Missing merchant-order reference.
   - Amount/currency mismatch.
   - Duplicate delivery or repeated lookup response.
   - Invalid authentication and rate-limit responses.
   - Fixture provenance and provider/API version.

## Currency units\n\nFiat currencies use integer minor units with two decimal places. BTC uses integer satoshis (100,000,000 satoshis = 1 BTC). No floating-point arithmetic is used for conversion. LNbits documents payment amounts in satoshis; its checking response does not provide a structured merchant order ID, so it cannot currently pass the exact-order comparator.\n\n## Normalized adapter output

Only after the contract is verified may an adapter return the provider-neutral shape consumed by payment-core/transaction-evidence.js:

- providerId
- externalTransactionId
- merchantOrderId (required for a positive match)
- amountMinor (non-negative safe integer; intent matching requires a positive exact amount)
- currency (enabled currency code)
- settlementStatus (SETTLED, PENDING, FAILED, REFUNDED or UNKNOWN)
- observedAt (optional parseable timestamp)

The adapter must not set payment state, write payment events, create invoices, initiate transfers or issue refunds.

## Matching and state boundary

A provider record can become READ_ONLY_MATCH only when all of these match exactly:

- Provider ID.
- Merchant order reference.
- Positive safe-integer amount in minor units.
- Supported currency.
- Provider status normalized to SETTLED.
- Payment intent status is PENDING, PROCESSING or UNKNOWN.

A read-only match is evidence for review/reconciliation only. It does not authorize a PAID transition. The existing state engine continues to require separately verified webhook evidence bound to the exact provider, delivery identifier and payload hash.

## Provider-specific implementation status

### BTCPay Server — read-only invoice lookup implemented

- Uses the documented Greenfield `GET /api/v1/invoices/{invoiceId}` route with the configured store-scoped API key.
- Maps `metadata.orderId` as the merchant order reference; it does not infer an order reference from invoice ID or description.
- Converts fiat decimal amounts to integer minor units without floating-point arithmetic; BTC decimal amounts are converted to satoshis.
- Only base status `Settled` with no additional exception (or `None`) maps to `SETTLED`. `PaidPartial`, `PaidOver`, `PaidLate`, `Marked`, and other exceptions map to `UNKNOWN`.
- The adapter is read-only and requires a stored provider invoice reference. No invoice is created.

### LNbits — read-only payment status lookup implemented, matching intentionally blocked

- Uses documented `GET /api/v1/payments/{checking_id}` with the configured Invoice Key.
- Maps integer `details.amount` as satoshis and `success` plus `paid=true` to `SETTLED`.
- The documented status response does not expose a structured merchant order reference. The adapter therefore emits `merchantOrderId: null`; the generic comparator rejects it as `MERCHANT_ORDER_REFERENCE_MISSING`.
- BTC intents use satoshis as integer minor units. This does not enable an LNbits positive match until a trusted order-reference contract is available.
- No invoice is created, no hold invoice is settled, and no payment is sent.

### OpenNode — read-only charge retrieval implemented; response mapping deliberately blocked

- Uses the documented `GET /v2/charge/{id}` route with the Development API key and Development host only.
- The publicly readable API reference confirms the route and charge ID but does not expose a sufficiently detailed stable response schema for exact amount, currency, order ID and status field mapping.
- The adapter confirms a successful read only and returns `READ_SUCCEEDED_MAPPING_BLOCKED`; it never produces normalized transaction evidence or a positive match.
- Production API use remains disabled.

Webhook authentication and provider event payload contracts remain separate gates. Lookup success does not replace webhook verification.

## Acceptance gate

A provider lookup adapter is ready for review only when:

- The contract record above is complete and supported by provider documentation.
- Sanitized provider-generated fixtures cover success and failure cases.
- Tests assert exact field mapping and fail-closed behavior for unknown statuses and missing order references.
- Tests prove the adapter performs only the documented read-only request.
- No provider response can call the payment state engine or mutate payment state.
- The provider's webhook authentication contract is separately verified; lookup success does not replace webhook verification.

Until these gates are met, the provider remains connectivity-only and reconciliation reports lookup as not implemented.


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
