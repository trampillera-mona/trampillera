# TRAMPILLERA — Federated Multi-Core Intelligence Architecture v1.0

**Document ID:** TRP-ARCH-MCORE-001  
**Status:** Proposed target architecture / source-conformance baseline  
**Date:** 2026-12-09  
**Branch:** `feat/federated-multi-core-architecture`  
**Production impact:** Documentation and schema foundation only. No runtime, database, secret, permission, or Render changes are included in this change.

## 1. Architecture decision

TRAMPILLERA adopts a **Federated Multi-Core Intelligence Architecture (FMCIA)** as its target logical architecture.

The system is not defined as one monolithic AI brain, nor as a loose collection of unrelated agents. It is a layered network of independently bounded specialist cores, coordinated through governed interfaces and shared platform services.

The architecture has:

1. a human/operator governance boundary;
2. a coordination and policy core;
3. multiple specialist intelligence and execution cores;
4. domain-specific child cores embedded in products and workspaces;
5. shared federation services for identity, memory references, events, evidence, model routing, observability, and recovery;
6. replaceable model and compute infrastructure.

**A core is a bounded capability and authority domain, not necessarily a separate neural network, model, process, service, or database.** A core may use one model, multiple models, deterministic algorithms, tools, curated knowledge, or other cores through declared contracts.

This distinction allows the architecture to scale without prematurely creating microservices or multiplying model costs.

## 2. Governing principles

- **Human authority remains explicit.** The Operator retains platform-level authority over policy, access, credentials, production releases, budgets, and exceptional risk.
- **Coordination is not ownership.** JARVISER coordinates work but does not silently take ownership of specialist or product data.
- **Federation over forced centralization.** Specialist cores can collaborate peer-to-peer through governed bridges; they do not need every request to pass through one central model.
- **Bounded autonomy.** Each core receives only the capabilities and data scopes required for its declared purpose.
- **Replaceable intelligence.** Models, providers, algorithms, and compute nodes can be replaced behind stable contracts.
- **Evidence before status.** DISCOVERED, REGISTERED, CONFIGURED, ENABLED, HEALTHY, EXECUTED, and VERIFIED are distinct states.
- **No simulated success.** A manifest, UI tile, accepted job, or model response does not prove a completed or verified operation.
- **Failure containment.** A failed specialist core must not corrupt unrelated domains or disable the entire platform.
- **Incremental delivery.** Logical separation comes first; process/service extraction happens only when justified by measured need.
- **Data minimisation.** Shared memory means governed references and access, not unrestricted copying of every core's private state.

## 3. Layered logical topology

```text
L0  HUMAN / OPERATOR GOVERNANCE
    Policy ownership · release authority · access and risk decisions
                         |
L1  JARVISER COORDINATION & GOVERNANCE CORE
    Intent decomposition · planning · routing · delegation · approvals
    lifecycle coordination · audit correlation · conflict escalation
                         |
L2  FEDERATED SPECIALIST CORE NETWORK
    +----------------+  +----------------+  +----------------------+
    | RIMA           |  | OLAMAQ         |  | VERIFICATION /       |
    | research       |  | compute,       |  | EVIDENCE CORE        |
    | strategy       |  | memory, energy |  | provenance, claims,  |
    | synthesis      |  | execution      |  | rights and review    |
    +----------------+  +----------------+  +----------------------+
    +----------------+  +----------------+  +----------------------+
    | LAMINARIA      |  | SECURITY CORE  |  | DOMAIN CORE NETWORK  |
    | resilient      |  | identity,      |  | media, real estate,  |
    | information    |  | policy, threat |  | education, industry, |
    | verification   |  | boundaries     |  | spatial, maritime…  |
    +----------------+  +----------------+  +----------------------+
                           |               /
              ---- governed core-to-core bridges ----/
                         |
L3  FEDERATION SERVICES
    Core registry · capability registry · event bus · task ledger
    identity/policy · memory index · evidence ledger · model router
    audit · observability · recovery · calendar/time coordination
                         |
L4  EXECUTION & RESOURCE FABRIC
    Model providers · local inference nodes · OLAMAQ resource adapters
    databases · object storage · queues · APIs · application runtimes
                         |
L5  PRODUCT / WORKSPACE INSTANCES
    TRAMPILLERA MEDIA · LUXIMMO · WEBCodePath · DIL · other approved
    products and delegated client/site/app twins
```

This is a logical topology, not a mandatory deployment diagram. Several cores may initially execute inside the existing Node.js application. A core may also be deployed locally or as a separate service later, provided its contract and trust boundary remain stable.

### 3.1 Three complementary network directions

- **Vertical:** a core delegates to its own bounded child capabilities and receives their results.
- **Horizontal:** specialist cores exchange typed requests and evidence through explicit bridges.
- **Federated:** product or local-node cores operate within their own scopes while interoperating with shared TRAMPILLERA services.

The coordination core is the default planner and policy enforcement point for cross-domain work. It is not a compulsory proxy for every local read or deterministic operation.

## 4. Foundational core roles

The following are architectural roles and intended boundaries. Their listing does not assert that each core is already implemented or running.

| Core | Intended responsibility | Boundary |
|---|---|---|
| **JARVISER CORE** | Orchestration, task planning, capability selection, delegation, policy checks, workflow trace and escalation | Does not own every domain's records or bypass approvals |
| **RIMA SERENDIPITY** | Research, strategic intelligence, synthesis, hypothesis generation and discovery of relationships | Research outputs remain attributed, confidence-labelled and evidence-linked |
| **OLAMAQ** | Compute/resource execution, memory and storage adapters, energy/resource accounting, local/edge runtime and operational execution | Executes only explicitly granted capabilities; does not grant itself authority |
| **LAMINARIA** | Resilient information intelligence, fact-checking, corporate intelligence and editorial evidence workflows | UNVERIFIED is not FALSE; verification and rights are separate |
| **VERIFICATION / EVIDENCE CORE** | Source provenance, claim/evidence graph, independent checks, evidence retention and review records | A hash or model opinion alone is not proof of truth |
| **SECURITY CORE** | Identity boundaries, policy evaluation, threat controls, secret references and security event analysis | Cannot self-approve privilege escalation or conceal audit events |
| **DOMAIN CORES** | Specialist product intelligence and workflows, such as real estate, media, education, industrial intelligence, spatial and maritime systems | Domain-owned data and rules remain with the owning product/module |

RIMA, OLAMAQ, LAMINARIA and other named cores may be composed of smaller sub-cores. A sub-core is registered only when it has a stable purpose, contract, owner, permission scope, and verification criteria. Avoid creating a new core for every feature or screen.

## 5. Core anatomy and contract

Every registered core must declare:

- immutable stable key and human-readable name;
- core type and bounded purpose;
- accountable owner and escalation path;
- semantic version and compatible contract versions;
- lifecycle and evidence-backed health state;
- capabilities offered and capabilities required;
- API/event interfaces and schemas;
- data ownership, memory class and retention policy;
- permission requirements and prohibited actions;
- model/provider/tool dependencies;
- timeout, retry, idempotency and failure behaviour;
- audit correlation and evidence requirements;
- resource budget and operational limits;
- recovery, disablement and replacement procedure.

A JSON Schema foundation is provided at `schemas/federated-core-manifest-v1.schema.json`. It validates the declaration shape; it does not instantiate, authorize, or run a core.

### 5.1 Lifecycle

`PROPOSED → REGISTERED → CONFIGURED → ENABLED → HEALTHY`

Operational outcomes are recorded separately:

- `DEGRADED` — partial capability or dependency impairment;
- `FAILED` — a specific health or execution check failed;
- `DISABLED` — deliberately unavailable;
- `RETIRED` — no longer eligible for new work.

A core may be ENABLED while its health is UNKNOWN. Health checks must identify the exact dependency tested and the time/evidence of the check.

## 6. Intelligence, model and compute separation

The architecture separates five concepts:

1. **Core:** responsibility, contract, data boundary and authority.
2. **Model:** a replaceable inference component used by a core.
3. **Skill/tool:** a callable operation with a defined input/output and permission scope.
4. **Memory/knowledge:** retained data, references, embeddings or curated records under an access and retention policy.
5. **Execution node:** the local or cloud resources on which a model, tool or core runs.

One core may route to multiple models; one model may serve multiple cores under separate policy contexts. A model provider being listed or configured is not proof that inference is available. Provider routing must retain provider/model identity, timestamps, cost/usage where available, timeout and failure information.

## 7. Federation and communication

Core-to-core communication must use typed, versioned contracts over an approved bridge:

- synchronous API for bounded request/response operations;
- event bridge for asynchronous state changes;
- durable task/job ledger for work that must survive process restarts;
- evidence bridge for source-linked facts and review records;
- identity/policy bridge for subject and capability checks;
- model/engine bridge for replaceable inference and compute.

Every cross-core request carries a correlation ID, caller core identity, requested capability, data classification, deadline, idempotency key where mutations are possible, and evidence references where applicable.

A receiving core validates the caller and permission itself. A caller's prompt, model output, or source document cannot grant permissions. Source content is untrusted data, never executable policy.

## 8. Memory architecture

Memory is layered rather than a single unrestricted shared vector store:

- **Core-local memory:** private operational state and specialist working context.
- **Product/domain memory:** records owned by a product or domain core.
- **Shared knowledge index:** discoverable references to approved knowledge, with source, owner, classification, freshness and access checks.
- **Evidence ledger:** append-only provenance, claims, verification decisions and corrections.
- **Execution memory:** task state, decisions, outputs, failures and correlation identifiers.
- **Operator policy memory:** authoritative platform configuration and approved governance decisions.

Cross-core retrieval returns only records the requesting subject is allowed to access. The shared index may store metadata and references rather than duplicating sensitive source material. Retention, correction, deletion, legal hold and user privacy rules remain explicit.

## 9. Governance and safety boundaries

- The Operator controls production release, credentials, platform-wide policy and exceptional permissions.
- JARVISER may plan and delegate within its explicitly granted scope.
- A specialist core cannot grant itself new capabilities, change another core's owner, or rewrite another domain's records.
- Domain cores own their business invariants and authorize their own mutations.
- Publication, financial, legal, security-sensitive and externally consequential actions require the relevant human or policy approval.
- The audit ledger records actor, core, action, target, scope, timestamp, decision, result, correlation ID and evidence reference. Corrections append new events; history is not silently overwritten.
- Missing evidence is UNKNOWN / NOT RECONCILED, not an inferred success or failure.
- Calendar and timers coordinate deadlines and elapsed time; they do not prove that work was performed.

## 10. Product-level composition

A product can host a domain core and a set of subordinate specialist cores without creating a separate platform-wide control plane.

Example — **LUXIMMO Domain Core**:

- Property Intelligence;
- Market Intelligence;
- Spatial & Infrastructure Intelligence;
- Financial Calculation;
- Client & Agent Workflow.

These are proposed bounded capabilities. They must use licensed/authorized data, expose their own confidence and provenance, and keep financial calculations distinguishable from advice or verified market facts.

The same composition pattern can be applied to TRAMPILLERA MEDIA, WEBCodePath, DIL and other approved products. Product-specific data remains product-owned; common identity, event, audit and model-routing services are reused by contract.

## 11. Current implementation conformance snapshot

This section is a source-based assessment of the repository baseline inspected for this change. It is not a live Render or authenticated database audit.

| Capability | Evidence-based status | Notes |
|---|---|---|
| Federated modular architecture | **PARTIAL / documented** | Existing federated module recovery specification and module contracts establish logical boundaries |
| Single deployable application | **REAL** | Current README describes one Node.js application and PostgreSQL |
| JARVISER provider adapter | **PARTIAL / source implementation** | Provider-neutral boundary with Qwen default and OpenAI alternative; not a durable multi-agent runtime |
| JARVISER orchestration runtime | **NOT ESTABLISHED** | Existing portfolio describes single-turn chat; a durable planner/router/worker execution fabric is not verified |
| RIMA as an independently running core | **CONCEPT / NOT VERIFIED IN THIS REPOSITORY** | Portfolio records a research/strategy direction, not a deployed core runtime |
| OLAMAQ as an independently running core | **CONCEPT / NOT VERIFIED IN THIS REPOSITORY** | Resource/execution architecture is a target role, not a verified integrated runtime |
| LAMINARIA verification workflows | **PARTIAL / RESEARCH DIRECTION** | Existing source/evidence pipeline and newsroom gates provide foundations; full domain intelligence core is not established |
| Core registry and manifest loader | **NOT IMPLEMENTED** | This change adds the manifest schema and specification only |
| Federated event/task fabric | **PARTIAL / NOT ESTABLISHED AS GENERAL CORE FABRIC** | Existing module/API mechanisms exist; a general durable cross-core bus is not verified |
| Shared memory governance | **NOT IMPLEMENTED AS A GENERAL SERVICE** | Existing domain stores and curated knowledge do not equal federated memory |
| Runtime health and independent core verification | **PARTIAL** | Existing health/status endpoints cover named dependencies, not a multi-core network |

Do not convert any CONCEPT, PARTIAL or NOT VERIFIED row into a production claim without implementation and runtime evidence.

## 12. Incremental implementation roadmap

### Phase A — Architecture and contracts
- Approve this target architecture and its boundaries.
- Validate the manifest schema in CI.
- Register only already evidenced capabilities, with honest lifecycle states.
- Publish core ownership, capability and dependency maps.

### Phase B — Registry and policy
- Add a versioned Core Registry backed by PostgreSQL.
- Add server-side core identity and scoped capability checks.
- Add append-only core lifecycle and policy audit events.
- Keep registration separate from activation.

### Phase C — Execution fabric
- Add a durable task ledger and transactional outbox only when required by a real workflow.
- Add typed API/event bridges, correlation IDs, idempotency and bounded retries.
- Start with the existing JARVISER provider adapter; do not claim multi-agent execution until it exists and is tested.

### Phase D — Specialist core pilots
- Pilot one bounded specialist core with read-only access and measurable acceptance checks.
- Introduce RIMA/OLAMAQ adapters only when their contracts and runtime evidence are available.
- Add product domain cores one product at a time, preserving product data ownership.

### Phase E — Federation and resilience
- Add controlled peer-to-peer delegation, local/edge nodes, failover and recovery.
- Measure latency, reliability, cost and failure containment before extracting processes or adding infrastructure.

## 13. Acceptance and release gates

A core is not production-ready until:

1. its manifest validates;
2. its owner, capabilities, dependencies and permissions are explicit;
3. unauthorized calls are rejected server-side;
4. its data boundary and retention policy are tested;
5. success, timeout, retry, duplicate request and dependency failure cases are tested;
6. audit records identify caller, action, target, result and correlation;
7. health checks prove only the dependencies they actually test;
8. a failure does not corrupt or disable unrelated cores;
9. rollback/disablement is documented and exercised;
10. production runtime checks independently verify the deployed version.

## 14. Compatibility with existing architecture

This specification extends, rather than replaces, the existing Federated Architecture Recovery & Conformance Specification and Unified Platform Architecture Specification.

The initial deployment remains a modular monolith on the existing Render Node.js service and PostgreSQL. No new Render service, queue, broker, database, model provider, secret, permission, or deployment is required by this documentation change.

**Release rule:** Git documentation and schema are not a running core network. Production deployment remains an explicit Operator decision.
