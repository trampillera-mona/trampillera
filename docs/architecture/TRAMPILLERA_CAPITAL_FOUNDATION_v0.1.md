# TRAMPILLERA CAPITAL — Foundation Specification v0.1

**Status:** PROPOSED / NOT IMPLEMENTED  
**Date:** 2026-12-02  
**Branch:** `feat/trampillera-capital-foundation`

## 1. Mission

TRAMPILLERA CAPITAL is the shared treasury, financial-records and capital-allocation layer for the TRAMPILLERA federated ecosystem.

It is intended to help the ecosystem receive revenue, understand its available resources, fund products and projects, preserve reserves, and reinvest verified operating surplus into sustainable expansion.

**Operating principle:** JARVISER strengthens human financial judgment. It may analyse, forecast and prepare proposals; it must not independently take custody of funds, sign transactions, or execute unapproved investments.

## 2. First implementation boundary

The first release is a **Capital Desk with a verifiable internal ledger**. It is not a bank, exchange, payment processor, investment fund, wallet custodian, or autonomous trading system.

Version 0.1 must support:
- manually recorded income, expense, transfer and adjustment entries;
- project and cost-centre registry;
- budgets, reserve targets and funding requests;
- immutable journal entries with balanced postings;
- approval workflow and append-only audit trail;
- dashboard totals calculated from posted ledger entries;
- explicit distinction between verified, pending, estimated and unverified data.

Version 0.1 must NOT:
- request or store seed phrases, private keys, recovery codes or wallet passwords;
- initiate blockchain transfers or payments;
- connect to banks or brokerages;
- trade, lend, stake, bridge, or invest funds;
- describe a forecast or proposal as realised revenue or verified profit.

## 3. Architecture decision

Reuse the existing TRAMPILLERA application rather than introducing a second platform.

| Layer | v0.1 choice | Reason |
|---|---|---|
| Existing application/API | Existing Node.js service and routing conventions | Lowest-risk integration with the deployed platform |
| Language | TypeScript where supported by the existing build; otherwise follow current repository conventions | Avoid a framework migration |
| Database | Existing PostgreSQL | Durable records and transactional consistency |
| Data access | Existing database adapter/migration system | Reuse established patterns |
| UI | Existing Control Plane visual system and authenticated management shell | One operational environment |
| AI | Existing JARVISER provider adapter / Reactor | No duplicate AI gateway |
| Jobs | PostgreSQL-backed jobs or existing worker pattern first | Avoid adding Redis before workload requires it |
| Hosting | Existing Render service and database | No new paid infrastructure for the first milestone |
| Source control | GitHub feature branch + reviewed PR | Isolated, reversible delivery |

Potential later adapters (not v0.1 dependencies): Safe multisig or another non-custodial wallet; supported payment processors; chain event indexers; Redis/queue worker when measured demand justifies it.

Do not introduce Next.js, NestJS, BullMQ, a new database, or a blockchain dependency without first inspecting the current application and documenting a concrete need.

## 4. Logical modules

1. **Capital Overview** — available, reserved, committed and pending amounts, with source and freshness labels.
2. **Revenue Register** — revenue events, payer/reference, currency, date, evidence and verification state.
3. **Treasury Ledger** — immutable double-entry journal.
4. **Project Funding** — project budgets, funding requests, allocations and actual spend.
5. **Reserve Policy** — user-approved minimum reserve and obligations schedule.
6. **JARVISER Capital Intelligence** — read-only analysis, forecasts and funding proposals.
7. **Approvals & Audit** — human approval, role checks, decision rationale and complete history.
8. **External Adapters** — future isolated connectors; disabled until separately reviewed and authorised.

## 5. Ledger rules

- Use double-entry accounting: each posted journal transaction must balance within one currency.
- Store monetary values as integer minor units (for example, cents) plus an ISO 4217 currency code. Never use binary floating-point for money.
- Do not silently convert currencies. FX conversions require explicit rate, source, timestamp and paired postings.
- Draft and pending records do not affect posted balances.
- Posted entries are immutable. Corrections use reversing entries and a new replacement entry.
- Every external event has an idempotency key to prevent duplicate posting.
- Every entry records actor, timestamp, source, evidence reference, status and correlation ID.
- A wallet's on-chain balance is a separate observation; it is not automatically the accounting ledger balance.

### Initial account categories

- Assets: cash/wallet balances (only when evidenced), receivables.
- Liabilities: payables, refunds due, taxes/fees payable.
- Equity / opening balance: explicitly documented opening position.
- Income: product sales, services, licensing, subscriptions, partner revenue.
- Expenses: hosting, software, production, contractors, distribution and other approved costs.
- Restricted / reserved funds: tracked by purpose and availability policy.

The chart of accounts must be configurable and reviewed before production accounting use.

## 6. Core data model (logical)

- `capital_accounts`: account code, name, type, currency, status.
- `capital_journals`: journal ID, effective date, status, source, evidence, actor, idempotency key.
- `capital_postings`: journal ID, account ID, debit_minor, credit_minor, currency.
- `capital_projects`: project code, owner, lifecycle status, approved budget and metadata.
- `capital_budgets`: project/cost centre, period, currency, limit and approval reference.
- `capital_funding_requests`: request, purpose, amount, assumptions, risk notes and decision.
- `capital_approvals`: approver, action, timestamp, policy version and rationale.
- `capital_evidence`: evidence type, reference, checksum where applicable, verification status.
- `capital_audit_events`: append-only record of sensitive reads and all mutations.

All tables require stable IDs, created/updated timestamps where appropriate, foreign keys, indexes and migration rollback notes. Sensitive records must be access-controlled.

## 7. Approval policy

Suggested initial policy (values are configuration, not hard-coded):

- Recording a draft: authorised finance operator.
- Posting a journal: separate reviewer or an explicitly authorised role.
- Creating a project budget: project owner proposes; capital controller approves.
- Moving funds between internal allocations: approval within a pre-authorised budget.
- Any external payment, wallet transfer, investment, exchange or irreversible action: explicit human approval at execution time, with amount, destination, network, fees and purpose displayed.
- AI-generated proposals are never approvals.
- No single AI agent may approve its own recommendation.

Use role-based access control, least privilege, MFA for privileged accounts where supported, CSRF protection, rate limits, secure session handling and secrets stored only in Render environment settings or an approved secret manager.

## 8. JARVISER integration contract

JARVISER receives read-only, permission-filtered and preferably aggregated ledger/project data.

It may return a structured proposal containing:
- proposal ID and creation time;
- data snapshot / reporting period;
- objective and project;
- recommended amount and currency;
- reserve impact;
- assumptions and source references;
- downside scenarios and uncertainty;
- confidence and evidence status;
- required approver and expiry time.

JARVISER cannot write ledger postings, alter budgets, change wallet destinations, sign transactions or approve its own proposal. A human decision is persisted separately from the model output.

## 9. Expansion loop

1. Record incoming revenue with evidence.
2. Verify receipt and reconcile against the relevant source.
3. Calculate obligations and operating commitments.
4. Protect the approved reserve.
5. Calculate genuinely available surplus.
6. Ask JARVISER to rank project opportunities using explicit criteria.
7. Create a funding request with costs, milestones, risks and expected outcomes.
8. Obtain human approval and allocate a project budget.
9. Record actual spend and measurable outcomes.
10. Compare forecast with actuals; only realised, reconciled surplus can enter the next cycle.

No assumed percentage split is universal. Allocation rules must be configurable and approved against actual cash flow, obligations and risk.

## 10. Delivery sequence

### Milestone A — repository and schema inspection
Confirm the existing Node/PostgreSQL migration conventions, authentication, roles, audit model, route structure and test commands. No production changes.

### Milestone B — ledger foundation
Add isolated database migrations, account seed definitions, balanced journal validation, idempotency and tests. No external money movement.

### Milestone C — Capital Desk read-only view
Show ledger-derived balances, pending items, reserves and project budgets in the existing Control Plane shell.

### Milestone D — controlled workflows
Add draft journal creation, review/posting, funding requests, approvals and audit history.

### Milestone E — JARVISER intelligence
Add read-only analysis and proposal generation with evidence and uncertainty labels.

### Milestone F — external adapters
Only after security, legal, operational and reconciliation review. Each adapter is separately feature-flagged and independently testable.

## 11. Acceptance criteria for v0.1

- An unbalanced journal cannot be posted.
- A duplicate idempotency key cannot create a second posting.
- Draft/pending journals do not affect posted balances.
- Posted journals cannot be edited or deleted.
- Reversal preserves the original record and produces an auditable correction.
- Totals are derived from postings, not manually maintained balance fields.
- Currency totals are never mixed without an explicit FX record.
- AI output cannot mutate ledger state or execute an external action.
- Every sensitive mutation has an actor and audit event.
- No secrets or private keys are present in source control, logs or database fixtures.
- Automated tests cover the rules above.
- Production deployment remains a separate, manually approved step.

## 12. Verification language

Use these states consistently:
- **VERIFIED** — confirmed by a defined source and reconciliation procedure.
- **RECORDED** — entered into the system, not independently confirmed.
- **PENDING** — awaiting settlement, review or evidence.
- **ESTIMATED** — modelled or forecast value.
- **UNVERIFIED** — evidence is insufficient or unavailable.

**UNVERIFIED ≠ FALSE.**  
**NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.**

## 13. Current status

This document is an architectural proposal committed on an isolated feature branch. It does not mean the Capital Desk, ledger, wallet connection, AI investment capability or payment flow has been implemented or deployed.
