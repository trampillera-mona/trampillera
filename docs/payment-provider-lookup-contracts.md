# Payment Provider Transaction Lookup Contracts

## Purpose

This document defines the evidence required before implementing read-only transaction lookup for BTCPay Server, LNbits or OpenNode.

It is a contract checklist, not an implementation. No endpoint path, response field, settlement meaning or authentication rule is inferred here. Provider adapters must remain read-only until the exact contract is confirmed with provider documentation and reproducible sandbox fixtures.

## Current implementation boundary

| Provider | Existing adapter capability | Transaction lookup |
|---|---|---|
| BTCPay Server | Health, server information and configured store connectivity checks | Not implemented |
| LNbits | Wallet connectivity check using the configured Invoice Key | Not implemented |
| OpenNode | Development API balance check | Not implemented; production remains disabled |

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

## Normalized adapter output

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

## Provider-specific implementation gates

### BTCPay Server

- Existing adapter connectivity checks do not establish an invoice lookup contract.
- Confirm the exact invoice/transaction lookup route, API version, authentication permissions, order metadata field and settlement/finality semantics.
- Confirm the exact webhook signature contract independently with a provider-generated signed fixture before enabling delivery.
- Do not infer an order reference from invoice ID or description text.

### LNbits

- Existing wallet connectivity uses the configured Invoice Key; this does not prove which read-only transaction lookup permissions or routes are available.
- Confirm the exact payment lookup route, authentication scope, payment hash/reference semantics, amount units, currency behavior and settled-state meaning.
- Confirm how the merchant order reference is carried and retrieved.
- Do not treat wallet balance or invoice creation responses as settlement evidence.

### OpenNode

- Existing adapter is restricted to the Development API for this phase.
- Confirm the exact development transaction lookup route, authentication contract, amount units, order-reference field and settlement/finality semantics.
- Keep production API use disabled until development fixtures and security review are complete.
- Do not treat a development balance response as transaction evidence.

## Acceptance gate

A provider lookup adapter is ready for review only when:

- The contract record above is complete and supported by provider documentation.
- Sanitized provider-generated fixtures cover success and failure cases.
- Tests assert exact field mapping and fail-closed behavior for unknown statuses and missing order references.
- Tests prove the adapter performs only the documented read-only request.
- No provider response can call the payment state engine or mutate payment state.
- The provider's webhook authentication contract is separately verified; lookup success does not replace webhook verification.

Until these gates are met, the provider remains connectivity-only and reconciliation reports lookup as not implemented.
