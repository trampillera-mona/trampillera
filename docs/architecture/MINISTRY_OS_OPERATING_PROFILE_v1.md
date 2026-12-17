# TRAMPILLERA MINISTRY OS — Operating Profile v1

**Status:** Proposed operating baseline; not a production activation  
**Owner:** TRAMPILLERA Platform Governance  
**Minister / Chief Orchestrator:** JARVISER CORE (jarviser.coordination)  
**Authority:** Human Operator / Platform Owner retains final authority  
**Execution mode at adoption:** SIMULATION_ONLY  
**Audit snapshot:** 2026-12-12

## 1. Executive decision

Build MINISTRY OS as the governance and coordination layer over the existing TRAMPILLERA application and database. Do not create a parallel organization, duplicate task ledger, or always-on agent fleet.

JARVISER is the Minister and Chief Orchestrator. These are two logical planes of one core:

- **Governance plane:** mandate, permissions, policy checks, approvals, escalation and ministerial decision journal.
- **Orchestration plane:** intent decomposition, department routing, task lifecycle, dependency management, deadlines, hand-offs and result collection.

The Human Operator remains the final authority for platform policy, budgets, access, core activation, production release, publication, financial actions, external communications, destructive operations and consequential organizational decisions. JARVISER cannot expand its own permissions, approve its own consequential actions, disable independent audit, or silently rewrite an application's source journal.

## 2. Design principles

1. No simulated success; only verified results.
2. Unverified is not false. Missing evidence is not success.
3. No agent without a registered identity and declared capabilities.
4. No task without an owner, scope, deadline or explicit no-deadline reason, and correlation ID.
5. No result without provenance and evidence references.
6. No privilege without an explicit grant.
7. No production side effect without the required human approval.
8. Each application owns its own calendar, timer and operational journal.
9. The Minister keeps a separate append-only decision and reconciliation journal.
10. Prefer existing infrastructure and on-demand execution over permanent idle workers.

## 3. Existing implementation discovered on 2026-12-12

### 3.1 Ministry organization and work desk

The production PostgreSQL database contains:

- 29 rows in ministry_units.
- 19 rows in ministry_role_queues.
- 0 rows in ministry_staff_role_assignments.
- 0 rows in ministry_work_orders.
- 0 rows in employees.

The main application already exposes administrator-protected Ministry registry and work-order routes and a Ministry control page at /control/ministry/. This is an organizational and human work-queue surface. It must not be represented as an active AI-agent fleet.

All seeded units and roles remain REGISTERED. Do not invent staff identities or automatically assign people or agents.

### 3.2 JARVISER task model and pilot

The database contains jarviser_agents, jarviser_tasks, jarviser_events and jarviser_approvals; all four were empty in the audit snapshot. The task schema already includes lease and retry fields such as available_at, lease_owner, lease_expires_at, attempt_count and max_attempts.

The JARVISER Pilot is a separate Render service. Its documented contract is public-data-only and SIMULATION_ONLY; it has no durable queue, no enabled worker and no external side effects. Its current task ledger is bounded in-memory state plus Render logs. Ollama is not connected unless a reachable endpoint is configured and verified.

The pilot is a model/provider test surface, not the Ministry's production task engine.

### 3.3 Federated cores

Static manifests exist under config/federated-cores/, including JARVISER, RIMA, OLAMAQ, TOCE and verification/security declarations. They are declarative proposals, not active runtime identities.

At the audit snapshot:

- federated_core_registry: 0 rows.
- federated_core_instances: 0 rows.
- federated_core_runtime_heartbeats: 0 rows.
- federated_core_lifecycle_events: 0 rows.
- federated_core_message_audit: 0 rows.

The registry loader is explicitly read-only and returns activationEnabled:false. Core registration, trust-key issuance, runtime activation and lifecycle changes require their own approval and verified attestation.

### 3.4 Time, calendar and audit

The database contained 409 time_authority_events, five time_authority_timers, 104 audit_events and zero dil_calendar_events at the snapshot.

The time authority is already collecting events and has active timer records, but the five timers do not prove that every application has a complete calendar/timer adapter or that all events have been reconciled by the Minister. Keep each application's journal as the source record; use correlation IDs and UTC timestamps to compare, not overwrite, records.

### 3.5 Infrastructure and operational risks

- Main Render service: trampillera, Free plan, Frankfurt, Docker, root app/, automatic deploy disabled. Latest observed live deploy: commit 680e65d.
- JARVISER Pilot: separate Free Render web service; latest observed live deploy: commit d4e31da.
- PostgreSQL: trampillera-db, Free plan, PostgreSQL 18, Frankfurt; the observed expiry date was 2026-12-22. Resolve retention/continuity before expiry.
- No Render Key Value / Redis instance was found. Do not provision one until measured workload demonstrates a need.
- Main application logs showed repeated FeedBridge HTTP 502 errors.
- FeedBridge logs showed repeated process termination events (SIGTERM). The exact cause is not established by this audit. Keep this as an open reliability incident; do not treat it as a Ministry success or silently mask it.

## 4. Recommended authority and department model

JARVISER is the single coordination authority for task routing, not the owner of every specialist decision.

Recommended routing:

| Office / Core | Responsibility |
|---|---|
| Minister Secretariat | Mandates, priority, decision register, escalation |
| Research & Intelligence / RIMA | Research plans, analysis, evidence synthesis |
| Technology & Integration | Application adapters, APIs, reliability, deployment proposals |
| OLAMAQ | Compute and model execution, only when a runtime is actually connected |
| TOCE | Technology evaluation and controlled external capability discovery |
| Verification & Security | Independent evidence, provenance, policy and runtime attestation |
| Application directorates | Domain-specific task ownership and local journals |
| Human Operator | Final authority and approval of consequential actions |

A department may create temporary task-scoped working cells. Each cell must have a unique ID, named lead identity, task scope, allowed capabilities, budget, deadline, evidence requirements and closure record. A cell is not a persistent agent identity unless separately registered.

## 5. Task lifecycle

Use the existing JARVISER task state model where possible:

DRAFT → VALIDATING → QUEUED → RUNNING → VERIFYING → NEEDS_REVIEW / VERIFIED → APPROVED → COMPLETED

Terminal alternatives include FAILED, REJECTED and CANCELLED. Retries use RETRY_WAIT and must be bounded.

Rules:

- Validate identity, scope, classification, capability and idempotency before queueing.
- Claim work with a database lease; never let two workers own the same active lease.
- Record every transition as an event with actor, timestamp, correlation ID and evidence.
- An expired lease makes work eligible for controlled recovery; it does not prove the previous worker failed or that the task succeeded.
- A model response is an artifact, not a verified result.
- Independent review must not be performed by the same execution identity that produced the result.
- Completion requires the evidence and approval conditions defined by the task contract.

## 6. Initial resource policy

The first operational profile deliberately stays small:

| Setting | Initial value | Reason |
|---|---:|---|
| Dispatch | On demand | Avoid idle compute and recurring costs |
| Enabled workers | 0 until implemented and tested | No production worker currently verified |
| Concurrent tasks | 2 maximum | Matches the proposed JARVISER core resource budget |
| Attempts | 2 maximum | One bounded retry; avoid retry storms |
| Task runtime | 300 seconds maximum | Matches the proposed JARVISER core manifest |
| Queue backend | Existing PostgreSQL schema | Durable state without a new service |
| Redis | Not required initially | No measured need yet |
| Agent fleet | No always-on fleet | Start with task-scoped workers |
| Paid model/provider | Disabled without approval | Protect the operating budget |
| External side effects | Disabled | Preserve SIMULATION_ONLY boundary |

These are proposed limits, not claims that workers or queue processing are currently active. The PostgreSQL queue implementation must use transactional claiming, lease expiry, idempotency keys and append-only events before a worker is enabled.

## 7. Capability and approval matrix

| Capability | Initial policy |
|---|---|
| Read approved project context | Allowed within granted scope |
| Analyze public information | Allowed; output starts UNVERIFIED |
| Draft text, plans and reports | Allowed; no publication |
| Validate structure and evidence references | Allowed |
| Read private/confidential data | Denied by default; explicit policy required |
| Send messages or contact third parties | Human approval required |
| Publish editorial or public content | Human editorial approval required |
| Financial transaction or purchase | Human approval required |
| Change credentials, permissions or trust keys | Human approval required |
| Deploy, restart, scale or alter production infrastructure | Human approval required |
| Delete data or retire a core | Human approval required |

A request to plan an operation is not permission to execute it. An approved plan is not proof of execution. A successful API response is not proof of the resulting system state.

## 8. Event and journal contract

Every cross-application hand-off should carry:

- event_id, application_id, task_id, correlation_id
- event_time_utc, recorded_at_utc, source timezone
- actor_id, actor_type, action, entity_ref
- previous and resulting state
- outcome: SUCCEEDED, PARTIAL, FAILED, SKIPPED or BLOCKED
- evidence references, source URLs or artifact hashes
- error code and approval reference where applicable

The source application records its own event. JARVISER records the receipt, reconciliation, finding and decision in the Ministry journal. A correction is a new event in the source application, not a silent rewrite by the Minister.

## 9. Implementation sequence

1. **Governance baseline:** adopt this profile and keep execution in SIMULATION_ONLY.
2. **Read-only registry adapter:** expose existing units, role queues, agent proposals, core manifests and runtime states in one authenticated view. Do not seed fictional agents.
3. **Durable queue adapter:** connect the existing jarviser_tasks and jarviser_events tables to a PostgreSQL-backed claim/lease worker. Add transactional and idempotency tests.
4. **One controlled worker:** run one task-scoped worker in simulation; test restart, duplicate delivery, lease expiry, timeout and recovery.
5. **Independent audit:** verify task outputs, provenance, approval gates, journal immutability and cross-application reconciliation.
6. **Control Center:** add agent/core status, queue depth, blocked tasks, stale heartbeats, evidence gaps, costs and ministerial decisions to the existing authenticated Ministry interface.
7. **Limited LIVE capability:** only after a separate human approval, with a documented rollback plan and a narrowly scoped capability allowlist.

## 10. Acceptance criteria before any LIVE worker

- No fabricated agent, staff identity, heartbeat, cost or provider availability.
- No duplicate active task lease under concurrent claims.
- A restart does not lose queued tasks or ministerial decisions.
- An expired lease is recovered without duplicate side effects.
- An unverified model response cannot transition directly to completed.
- A worker cannot approve its own consequential action.
- Unauthorized capabilities and expired approvals are rejected and logged.
- Source application journals remain independently owned.
- Ministerial decisions are append-only and attributable.
- All critical failure tests pass before the first LIVE capability is considered.

## 11. Current disposition

This profile is a configuration proposal and implementation contract. It does not register agents, issue trust keys, enable workers, provision Redis, change database contents, modify Render environment variables, publish content or deploy production code.

**Current verified posture:** organizational catalogue present; agent/core runtime activation absent; JARVISER pilot isolated and simulation-only; PostgreSQL-backed task processing not yet enabled; human authority preserved.
