# JARVISER CAPITAL — Technical Architecture

Status: architecture baseline for staged implementation; not a live financial system.
Module route: /capital/
Repository: trampillera-mona/trampillera
Deployment: Render only.

## Product objective

JARVISER CAPITAL is the financial operations and capital-allocation control layer for the TRAMPILLERA ecosystem. It turns verified operating income into governed reserves, operating capacity, approved product investment and measured reinvestment.

Expansion loop:

EARN → VERIFY → ALLOCATE → BUILD → MEASURE → REINVEST → EXPAND

The loop is not a promise of investment returns. Every reinvestment decision depends on realised, reconciled results and an explicit approval.

## System boundaries

1. Wallets and external providers hold or report funds. They are external sources, not the ledger.
2. The Capital Ledger records observed events and reconciled accounting entries.
3. Capital Engines calculate allocations, risk and scenarios from ledger data.
4. JARVISER Research gathers evidence and prepares recommendations.
5. Human approval controls any transfer, trade, commitment or material allocation.
6. Audit records preserve who/what/when, source evidence, decision and execution result.

JARVISER must never invent a balance, infer a transaction from a planned allocation, or report a prepared operation as completed.

## Module map

| Module | Responsibility | First implementation boundary |
|---|---|---|
| Capital Dashboard | Read-only summary and status | Derived only from reconciled ledger |
| Wallet Registry | Track wallet/provider identity and connection state | Metadata only; never store seed phrases/private keys |
| Cash Flow | Record income, expense, transfer and adjustment events | Imported/manual records; unverified until reconciled |
| Capital Ledger | Source of truth for posted entries | Append-only journal; corrections by reversal, not silent edits |
| Portfolio | Track holdings and valuation observations | Valuations timestamped and sourced; stale data marked |
| Investment Monitor | Opportunity research and watchlists | Research only; no order placement |
| Risk Engine | Exposure, concentration, liquidity and scenario checks | Deterministic rules with visible assumptions |
| Allocation Engine | Draft allocation proposals | Proposals only until approved |
| Reinvestment Engine | Calculate eligible realised surplus and propose reuse | Never auto-spend or auto-invest |
| Approval Desk | Human review and approval lifecycle | Required for material financial actions |
| Audit Ledger | Immutable event trail | Record state transitions and execution evidence |

## Technology choices

| Layer | Technology | Reason |
|---|---|---|
| UI | Existing static HTML/CSS/JavaScript | Fits current /capital/ module and avoids an unnecessary frontend migration |
| API | Existing Node.js 22+ / Express 5 | Reuse current server, security middleware and conventions |
| Database | Existing PostgreSQL through pg | ACID transactions, constraints, relational auditability |
| Schema evolution | Existing numbered SQL migration runner | Checksums, advisory lock and immutable migrations |
| AI research | Existing JARVISER core/provider adapters | Provider-neutral analysis; outputs remain advisory |
| Background work | Start with explicit/manual refresh; add Render worker/cron only for proven recurring jobs | Avoid idle infrastructure and hidden execution |
| Deployment | Render | Single deployment platform |

## Initial data model proposal

All monetary values use PostgreSQL NUMERIC with explicit currency codes. Do not use JavaScript floating-point arithmetic for ledger posting. Store exact decimal strings at API boundaries and perform authoritative arithmetic in PostgreSQL or a decimal-safe implementation.

- capital_wallets: wallet/provider reference, network, public address or account identifier, label, connection status, verification status, timestamps. No secrets.
- capital_accounts: internal account buckets such as operating, reserve, project and research.
- capital_events: observed external event; source reference, event type, amount, currency, occurred/observed timestamps, source payload hash, verification state.
- capital_journal_entries: posted accounting event with immutable status and unique external/idempotency reference.
- capital_journal_lines: debit/credit lines, account, amount, currency; each posted journal must balance per currency.
- capital_valuations: asset, quantity, unit price, currency, source, observed time and staleness state.
- capital_allocation_proposals: proposed percentages/amounts, assumptions, model version, status and expiry.
- capital_approvals: approver, decision, scope, limits, rationale and timestamps.
- capital_execution_intents: prepared action, provider, idempotency key, limits and approval reference; no provider execution until a separately reviewed adapter exists.
- capital_audit_events: append-only actor/action/entity, before/after hashes, evidence references and timestamp.

This is a proposal, not a migration. Names and constraints must be reviewed against existing database conventions before implementation.

## State and evidence vocabulary

Use explicit states rather than a single green success indicator:

- DISCOVERED: source or opportunity found.
- CONNECTED: provider connection established, not necessarily reconciled.
- OBSERVED: external event received.
- UNVERIFIED: evidence insufficient or not reconciled.
- VERIFIED: source and event checked against defined evidence.
- PROPOSED: allocation/action prepared but not approved.
- APPROVED: named human approved within explicit scope and limits.
- EXECUTING: provider action in progress.
- CONFIRMED: provider evidence confirms execution.
- FAILED / REJECTED / REVERSED: explicit terminal or corrective outcomes.

UNVERIFIED ≠ FALSE. Never equate missing data with zero, and never equate an API request being accepted with a completed transfer.

## API boundary proposal

Read-only first:
- GET /api/capital/overview
- GET /api/capital/wallets
- GET /api/capital/cash-flow
- GET /api/capital/portfolio
- GET /api/capital/opportunities
- GET /api/capital/audit

Controlled writes after authentication and tests:
- POST /api/capital/wallets — register metadata only.
- POST /api/capital/events/import — ingest an observed event idempotently.
- POST /api/capital/events/:id/reconcile — record verification decision and evidence.
- POST /api/capital/allocations — create a proposal only.
- POST /api/capital/allocations/:id/approve — approval with actor, scope and limits.

No transfer, trade, withdrawal, custody, signing or payment endpoint is in the initial scope.

## Mandatory controls before any financial execution

- Authentication and role-based authorization.
- Separate research, proposal, approval and execution permissions.
- Per-action and per-period limits; destination allowlists where applicable.
- Two-step confirmation for high-impact actions.
- Idempotency keys and replay protection.
- Reconciliation against independent provider evidence.
- Append-only audit trail and reversal workflow.
- Secret isolation; no seed phrases or private keys in the web app, database or model context.
- Kill switch and provider disconnect path.
- Explicit failure handling, timeouts and reconciliation after uncertain outcomes.

## Delivery phases

### Phase 0 — Foundation
Current PR adds the visual /capital/ foundation and a local-only allocation calculator. No live financial data or operations.

### Phase 1 — Read-only Capital Desk
Add authenticated read-only APIs, database-backed overview, wallet metadata registry and audit views. Data remains UNVERIFIED until reconciled.

### Phase 2 — Cash Flow and Ledger
Add immutable event ingestion, double-entry journal, idempotency, reconciliation and reversal tests. No external money movement.

### Phase 3 — Research and Allocation
Connect JARVISER Research to evidence-backed opportunity records, scenario analysis, deterministic risk rules and allocation proposals.

### Phase 4 — Approval and Controlled Execution
Only after security review, provider-specific integration, operational runbooks and user approval. Start with narrow, low-risk, allowlisted actions and manual confirmation.

### Phase 5 — Reinvestment and Expansion
Use realised surplus, verified operating metrics and approved budgets to finance product milestones. Track cost, revenue, payback assumptions and actual outcomes separately.

## Verification gates

- Unit tests for decimal math, allocation totals, journal balancing and state transitions.
- Integration tests for PostgreSQL constraints, rollback, idempotency and concurrent posting.
- Security tests for authorization, same-origin, rate limiting and secret non-disclosure.
- Provider contract tests using sandbox/test fixtures; never label fixtures as live funds.
- Runtime checks on Render after deployment; report exact commit and observed result.
- No production deployment or financial execution is implied by this document.
