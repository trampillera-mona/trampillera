# TRAMPILLERA UFI — Multi-Holding Financial Operating System

**Version:** 0.1  
**Status:** Architecture foundation / preview  
**Product identity:**  
**ONE FINANCIAL INFRASTRUCTURE. MULTIPLE CORPORATE STRUCTURES. DISTRIBUTED OWNERSHIP. UNIFIED CONTROL.**

> Unified control does not mean centralized ownership.

## 1. Purpose and product boundary

TRAMPILLERA UFI is a provider-neutral financial operating and coordination layer for a network of multiple corporate structures. It is designed to support independent holdings, operating companies, joint ventures, project entities and, in a later product stage, external organizations.

UFI is not defined as a bank, deposit taker, e-money issuer, custodian, payment institution, investment firm or regulated marketplace. It does not acquire a right to hold or control participant funds merely because it provides a common software interface.

The legal form of the wider organization is intentionally undecided. The architecture must support federated, centralized and hybrid governance without requiring a redesign.

## 2. Four identity principles

1. **One Financial Infrastructure** — common software, normalized financial workflows, shared control plane, integration contracts and reporting standards.
2. **Multiple Corporate Structures** — separate holding domains, legal entities, joint ventures, project companies and external participants.
3. **Distributed Ownership** — ownership of shares, assets, accounts and contractual rights remains defined by the relevant legal instruments and entity records.
4. **Unified Control** — common visibility, policy coordination, delegated authority, approval workflows, audit and exception management.

Unified control is an operational and governance capability. It does not itself confer ownership, signatory authority, a right to pool funds, or a right to instruct a participant's bank.

## 3. Design objectives

- Consolidate financial visibility while preserving entity-level books and responsibility.
- Normalize access to banks, licensed PSPs, e-money institutions, card networks and FX providers.
- Manage payment lifecycle, receivables, payables, treasury, reconciliation and reporting.
- Support multi-currency operations with explicit FX quotes, timestamps, fees and execution evidence.
- Enable controlled intercompany matching and settlement orchestration.
- Preserve an immutable, auditable financial history.
- Apply least privilege, segregation of duties and human approval to consequential actions.
- Keep AI advisory and evidence-oriented; never grant it autonomous financial signing or release authority.
- Expand from an internal platform to an external B2B software service only after separate product, legal and security review.

## 4. Logical architecture

### Layer A — UFI Core / Command & Control
- Network directory and participant registry.
- Identity federation and organization membership.
- Policy engine, role and attribute-based access control.
- Delegation, approval chains, limits and four-eyes controls.
- Audit trail, operational work queues and exception handling.
- Consolidated reporting with source and freshness labels.

### Layer B — Participant financial domains

Every participating holding or legal entity has a separately scoped financial domain:
- legal identity and jurisdiction metadata;
- bank and provider account references;
- entity-specific chart of accounts and ledger;
- budgets, cost centres, counterparties and contracts;
- payment and approval limits;
- tax, compliance and reporting attributes;
- access policies and authorized officers.

A parent or network-level user sees only the information and actions explicitly delegated to them.

### Layer C — Shared financial services
- Payment Hub and payment lifecycle.
- Receivables and collections.
- Payables, suppliers, payroll and contractor payments.
- Treasury and liquidity planning.
- Clearing / obligation matching.
- Settlement orchestration.
- FX quote and execution workflow.
- Reconciliation and financial close.
- Analytics, reporting and document evidence.

### Layer D — Provider abstraction

Adapters normalize provider-specific APIs and files. Each adapter has explicit capability declarations, authentication scope, idempotency behavior, webhook verification, retry policy, rate limits, status mapping, reconciliation evidence and operational health.

### Layer E — External institutions

Banks, licensed payment service providers, e-money institutions, card networks, FX counterparties, custodians and other regulated providers. Regulated execution remains with appropriately authorized institutions unless a separately licensed UFI entity is later established.

## 5. Participant examples

These are ecosystem examples, not declarations of current ownership, incorporation, bank relationships or verified operational status.

| Participant | Illustrative domain |
|---|---|
| DELFINO NEAPOLITANO | Industrial engineering and robotics for waterway / marine cleanup |
| TRAMPILLERA MEDIA | Media, digital products and creator platforms |
| LUXIMMO | Real estate, property intelligence and asset operations |
| NAZA CINEMA | Film distribution and creator ecosystem |
| COMMERCE | Trade and commercial operations |
| Future joint ventures | Project companies and external participants |

Each participant retains its own contracts, budgets, ledger, accounts, assets, obligations and signatories.

## 6. Core modules

| Module | Responsibility |
|---|---|
| UFI Command & Control | Network overview, queues, access, policies, approvals and audit |
| Payment Hub | Payment intent, instruction, attempts, provider routing and status |
| Receivables | Invoices, incoming references, allocation and collections |
| Payables & Payroll | Vendor obligations, payroll files and controlled payouts |
| Treasury | Cash position, liquidity forecast, funding requests and exposure |
| Clearing | Matching and proposed netting of obligations |
| Settlement | Coordinating actual settlement through authorized providers |
| Provider Abstraction | Normalized bank / PSP / FX adapter contracts |
| Multi-Entity Ledger | Double-entry journals, periods, reversals and entity boundaries |
| Risk & Compliance | KYB/KYC workflows, sanctions, limits, risk signals and audit evidence |
| Capital & Exchange | Financing opportunities and project funding records, subject to legal review |
| Analytics & Reporting | Consolidated and entity-level reporting, forecasts and variance analysis |
| API Gateway | Versioned APIs, webhooks, partner access and event contracts |

## 7. Financial data model

Do not collapse financial concepts into one generic transaction row.

- **LegalEntity** — legally accountable organization.
- **Holding / Participant** — organizational grouping and membership scope.
- **FinancialAccount** — provider-side account reference; never store credentials in ordinary entity records.
- **Payment** — business intent and commercial purpose.
- **PaymentInstruction** — instruction submitted for execution.
- **PaymentAttempt** — an individual provider execution attempt.
- **ProviderEvent** — signed or otherwise authenticated provider status event.
- **Settlement** — evidence of final or partial settlement.
- **JournalEntry / JournalLine** — immutable accounting record with balanced debit and credit lines.
- **Obligation** — amount owed by one party to another under a contract or invoice.
- **ClearingProposal** — calculated candidate offset of obligations; not itself a legal discharge.
- **FXQuote / FXExecution** — quoted rate and actual conversion evidence.
- **Approval** — actor, role, scope, decision, timestamp and policy version.
- **ReconciliationCase** — matching between provider statements, internal records and ledger entries.

### Payment status discipline

A typical lifecycle is:

**Draft → Approved → Submitted → ProviderAccepted / ProviderRejected → Pending → Settled / Returned / Failed**

The exact provider mapping varies by adapter. Submitted is not Settled. Provider acceptance is not necessarily final settlement. Ledger posting must be linked to a defined accounting event and evidence policy.

### Ledger invariants

- Double-entry: every posted journal balances per currency and accounting entity.
- Posted entries are never silently edited or deleted.
- Corrections use reversals and replacement entries.
- Every journal line belongs to one legal entity and one accounting book.
- Intercompany positions use explicit counterparty and agreement references.
- Multi-currency journals preserve original currency, functional currency, rate, source and timestamp.
- Period close and reopening require explicit permissions and audit records.

## 8. Clearing vs settlement

Clearing calculates, matches and presents obligations that may be offset. Settlement is the actual discharge of obligations through contractual mechanisms and authorized payment rails.

Example: A owes B 100,000 EUR; B owes C 60,000 EUR; C owes A 40,000 EUR. UFI may calculate a candidate net position and show the supporting obligations. It must not assume that multilateral netting is legally effective. Contractual basis, participant consent, insolvency treatment, jurisdiction, tax and accounting effects must be reviewed. Actual settlement is a separate instruction and evidence process.

## 9. Governance and permission model

The product must support several organizational modes:
- **Federated:** participants retain decision rights and opt into common infrastructure.
- **Centralized:** a parent authority may hold defined group-level powers, where legally established.
- **Hybrid:** shared network standards coexist with participant-specific authority and selected joint entities.

No mode is presumed by the software. Governance configuration records authority owner and scope, legal basis or mandate reference, permitted actions and limits, delegation and expiry, approval count and separation rules, emergency suspension procedure, evidence and audit requirements.

Recommended roles include platform operator, network governance administrator, holding administrator, entity finance officer, payment preparer, payment approver, treasury officer, compliance reviewer and read-only auditor. Roles are templates; production access must be entity- and action-scoped.

## 10. JARVISER and AI boundary

JARVISER may classify and extract financial documents, suggest invoice / statement matches, detect unusual movements and duplicate candidates, forecast cash needs, explain variances, prepare reports and recommend escalation.

JARVISER may not release or sign a payment, approve its own recommendation, change beneficiary or account details, bypass limits / MFA / approval chains / sanctions controls, make an autonomous credit or investment decision, or treat unverified data as fact.

Every AI-derived finding should carry source, timestamp, confidence / uncertainty and human review state.

## 11. Security, compliance and operational controls

- OIDC / SSO and MFA for privileged access.
- RBAC plus ABAC with tenant, holding, legal-entity, account, currency, amount and action scope.
- Segregation of duties and four-eyes approval for high-risk actions.
- Encryption in transit and at rest; managed secrets; key rotation.
- Signed webhooks and replay protection.
- Idempotency keys for payment creation and execution.
- Rate limits, provider circuit breakers and bounded retries.
- Append-only audit events with actor, authority, action, object, timestamp, correlation ID and outcome.
- Data minimization, retention schedules and jurisdiction-aware privacy controls.
- KYB/KYC, AML, sanctions and transaction monitoring through appropriately authorized providers and approved processes.
- Incident response, reconciliation breaks, dispute handling and operational continuity.

Compliance obligations depend on the actual service, role, customer, flow and jurisdiction. A software label does not remove licensing requirements.

## 12. Proposed technology foundation

Initial direction, to be validated against the existing TRAMPILLERA repository and deployment:
- Node.js / TypeScript modular monolith.
- PostgreSQL for operational records and accounting data.
- REST / OpenAPI for synchronous APIs.
- Transactional outbox and asynchronous queue for provider events and long-running tasks.
- OIDC, MFA, RBAC and ABAC.
- Object storage for controlled document evidence.
- Structured logs, metrics and distributed traces.
- GitHub for versioned source and Render for isolated preview / controlled deployment, consistent with the current project workflow.

Do not introduce microservices before domain boundaries and operational needs justify them. Do not add new infrastructure providers without an explicit architecture decision.

## 13. OpenReceive and existing payment experiments

OpenReceive / PAY LAB must be treated as a candidate provider or checkout integration boundary, not as UFI itself and not as proof of a production banking connection.

Before adoption:
1. Inspect the exact installed package and its license / API contract.
2. Map supported payment methods, jurisdictions, currencies and merchant responsibilities.
3. Verify whether the current integration is test-only, sandbox, or production-capable.
4. Define normalized UFI adapter contracts and error/status mapping.
5. Test idempotency, webhook authentication, retries, duplicate events and reconciliation.
6. Keep production execution disabled until provider approval, legal/compliance review, credentials, monitoring and an explicit operator go-live decision exist.

No credentials, secrets or real customer/payment data belong in this preview.

## 14. Capital & Exchange future scope

A future UFI Capital / Exchange workspace may catalogue financing needs, project opportunities, potential counterparties, indicative terms, document rooms and bilateral negotiation workflows.

The initial version should remain an information and workflow layer. Deposit-taking, investment intermediation, securities trading, crowdfunding, asset management, custody, lending or operation of a regulated marketplace may require specific authorizations and legal structures. Do not enable such activities by assumption.

## 15. Delivery roadmap and exit gates

| Stage | Scope | Exit evidence |
|---|---|---|
| M0 — Foundation | Domain model, entity boundaries, governance, audit and threat model | Reviewed specification and testable invariants |
| M1 — Core Operations | Participant registry, roles, approvals, receivables and payables records | Automated tests and permission-boundary tests |
| M2 — Ledger | Double-entry journals, periods, reversals and reconciliation | Ledger invariant tests and replayable audit |
| M3 — Provider Sandbox | Provider adapters, test credentials, webhooks and idempotency | Sandbox evidence; no production funds |
| M4 — Controlled Pilot | One legal entity, one authorized provider, strict limits | Legal/compliance approval and reconciled pilot |
| M5 — Network Expansion | Multi-holding, treasury, clearing and external B2B | Independent controls, resilience and operational audit |

## 16. Preview capability declaration

This preview is a static HTML interface with browser-local theme, navigation, review-note and CSV export controls. The visible participant and module data are illustrative. There is no backend integration, live balance, provider connection, real payment execution, KYB/KYC workflow, accounting ledger or production approval engine in this preview.

Capability status must be reported accurately:
- **REAL:** verified in the deployed runtime with evidence.
- **PARTIAL:** some implementation exists but contract or workflow is incomplete.
- **DEMO:** visual or local-only prototype.
- **NOT IMPLEMENTED:** no implementation exists.
- **UNKNOWN:** not yet inspected or independently verified.

## 17. Change control and rollback

- Keep UFI changes isolated on the UFI preview branch until reviewed.
- Do not merge into main or alter the production TRAMPILLERA service as part of this preview task.
- Preserve existing COMMERCE and PAY LAB resources and their independent deployment boundaries.
- Every capability change updates this specification and the preview capability declaration.
- A Render deployment is not evidence of provider connectivity or regulatory readiness.
- Rollback is performed by reverting the UFI preview branch to the prior verified commit and redeploying the isolated static preview.
