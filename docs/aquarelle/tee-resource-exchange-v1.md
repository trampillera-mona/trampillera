# TRAMPILLERA Economic Engine (TEE) — Resource Exchange v1

Status: prototype contracts and visual preview; no live ledger, credits, settlement or dispatch.

## Purpose
TEE accounts for accepted contributions and bilateral resource exchange inside TRAMPILLERA / TOCE. It is not a payment processor, currency, token sale, investment product or promise of cash redemption.

## Resource classes
- `compute`: metered GPU/CPU/worker capacity.
- `creative`: rights-cleared media and production assets.
- `intelligence`: research, reproducible benchmarks and verified technical work.
- `data_storage`: permitted storage, datasets and retention capacity.
- `network`: bandwidth, availability and node operations.

## Accounting rules
1. Contribution records are append-only. Corrections use explicit reversal/superseding records; no silent edits.
2. A contribution is not credited until evidence, participant identity, rights and delivery are accepted.
3. Idempotency keys and unique evidence references prevent duplicate credit.
4. RU are non-cash internal accounting units. They are not transferable outside the defined network and cannot be redeemed for money.
5. There is no universal fixed conversion rate between unlike resources. Every exchange records a negotiated valuation method, units, quality and expiry.
6. A contribution balance is not a debt or guaranteed claim against another participant.
7. Exchange offers are bilateral. Both parties approve the exact terms before any dispatch.
8. Settlement requires delivery receipts and acceptance by both parties. Disputes freeze settlement.
9. Paid provider spend remains separate from RU and requires explicit authorization.
10. Rights, consent, retention and privacy restrictions travel with every resource.

## State transitions
Contribution: submitted -> under_review -> accepted | rejected | disputed. Accepted entries can only be corrected through reversal records.

Offer: draft -> offered -> accepted -> in_delivery -> settled. Cancellation, expiry and dispute are explicit terminal/holding states.

Settlement: pending -> settled only when both parties accepted delivery; otherwise disputed or reversed.

## Trust boundaries
- JARVISER: policy and dispatch gate.
- LOUIS: creative specification; not automatic economic valuation.
- RIMA: evidence gathering; research leads do not create credits.
- OLAMAQ: metering and worker receipts.
- TOCE: node identity, owner consent and capacity attestations.
- TEE: contribution accounting and bilateral exchange records.

## Prototype UI
Open `/aquarelle/resource-exchange.html`. All displayed metrics and ledger rows are illustrative. No backend writes or provider calls are made.

## Not implemented yet
No PostgreSQL migration, live ledger API, Redis queue, wallet, blockchain, automated valuation, node dispatch or payment integration. Those require an isolated persistence decision and subsequent implementation review.
