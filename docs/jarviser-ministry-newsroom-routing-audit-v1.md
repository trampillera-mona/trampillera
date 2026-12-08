# JARVISER Ministry: Newsroom Routing & Journal Reconciliation Protocol v1

Status: proposed operating contract; implementation and production activation require separate verification.
Owner: JARVISER Ministry (ministerial orchestration role).
Scope: Shared Newsroom, participating TRAMPILLERA applications, and their local operational journals.

## 1. Governing model

The Shared Newsroom is a set of thematic desks (logical queues), not one undifferentiated feed. Each desk stores incoming records and their provenance. A record may carry multiple desk tags; classification does not itself authorize publication or delivery.

Initial desk taxonomy:
- Maritime & Shipbuilding
- Aerospace & Aviation
- Space
- Defence Technology & Systems
- Industrial Production & Shipyards
- Defence Markets & Economics
- Energy & Infrastructure
- Research & Innovation
- Supply Chains & Logistics
- International & Regional Affairs
- Strategy & Analysis

The taxonomy is extensible. A source item keeps its original publisher, canonical source URL, source key, external identifier, first-seen/captured timestamps, publisher publication timestamp, event timestamp (when independently known), language, region, category tags, content hash, parser version, image provenance/rights state, verification state, rights state, editorial state, and append-only review history.

Never substitute the capture date for the publisher publication date or event date. If an event date is not established, store it as unknown. Re-publication or syndication must be linked as a related/duplicate record rather than represented as a new event.

## 2. Intake and review gates

Pipeline:
1. Collectors and approved feed adapters ingest public/authorized source material into the appropriate desk queues.
2. Intake records are private working material: UNVERIFIED / DRAFT, rights PENDING_REVIEW unless the source registry explicitly establishes otherwise.
3. Automated checks perform normalization, URL/source validation, duplicate and near-duplicate detection, date parsing, category suggestions, provenance capture, and risk flags. Automated classification is advisory, never a verification decision.
4. Research and verification staff assemble source evidence and record their methods, timestamps, reviewer identity, and evidence references.
5. Editorial staff assess factual clarity, context, event/publication date distinction, relevance, language, attribution, and corrections.
6. Rights/compliance staff assess permitted use, image licensing, attribution, and restrictions.
7. The Minister reviews the completed dossier and records an explicit decision: APPROVE_FOR_ROUTING, RETURN_FOR_REVIEW, HOLD, or REJECT. The decision is attributable and append-only.
8. Only records satisfying all gates may enter application delivery queues.

Publication/delivery gate (all required):
- verification_status = VERIFIED;
- rights_status = APPROVED;
- editorial_status = APPROVED;
- ministerial_decision = APPROVE_FOR_ROUTING;
- source attribution and canonical original URL present;
- date fields and provenance recorded, with unknown values explicitly marked;
- no unresolved material discrepancy or active hold.

A verified record is not automatically published. Application delivery and public publication are separate permissions. Each destination application may have an additional editor/publisher gate.

## 3. Routing from desks to applications

Applications subscribe to explicit desk/category/region/language rules registered in a routing registry. Example DEFENCE subscription:
- Maritime & Shipbuilding
- Aerospace & Aviation
- Space
- Defence Technology & Systems
- Industrial Production & Shipyards
- Defence Markets & Economics
- selected Energy & Infrastructure and International & Regional Affairs items when defence relevance is evidenced.

Routing must be deterministic and explainable. Every delivery attempt records:
- item ID and content/version hash;
- destination application and matched subscription rule;
- ministerial decision ID;
- dispatched_at, delivery status, retry count and error;
- destination acknowledgement (or explicit lack of acknowledgement);
- destination-local journal reference, when supplied.

Use an idempotency key based on item ID + approved revision + destination. Retries must not create duplicate destination records. Revisions, corrections, withdrawals, and retractions are new append-only events; never silently overwrite a delivered item.

No application may receive unverified intake as an approved story. A separate monitor/preview endpoint may expose limited UNVERIFIED records for internal review only, clearly labelled and never mixed with approved editorial output.

## 4. Application-local journals and ministerial reconciliation

Each application owns and maintains its own operational journal. The Ministry does not replace, silently edit, or require all applications to write into one central journal. The Ministry reads authorized journal exports/snapshots and records its own reconciliation events.

Minimum journal event fields:
- immutable event ID and application ID;
- occurred_at and recorded_at (UTC ISO-8601);
- application-local sequence/version;
- task ID, responsible role/agent ID, and assignment reference;
- action/status/result, error or exception code;
- related article/item, delivery, calendar task, and timer references where applicable;
- evidence/proof references and content hash;
- correction/supersedes reference (never destructive edit).

Calendar and timer services already present in each application are the time basis for local task deadlines, run windows, and execution measurements. A calendar entry or timer alone is not proof of completion; it must be linked to a journal result and supporting evidence.

The Ministry reconciliation process compares snapshots and sequence ranges, not mutable copies. It checks missing sequence ranges, duplicate event IDs, timestamp anomalies, overdue assignments, task/result mismatches, delivery/acknowledgement mismatches, unexplained state transitions, and hash/provenance inconsistencies.

A missing journal, missing evidence, or absent acknowledgement is recorded as NOT RECONCILED / EVIDENCE MISSING; it is not automatically proof of misconduct or proof that work did not occur. Disputes and corrections remain visible and append-only. The Minister can request an explanation and assign a follow-up task but cannot rewrite an application's source journal.

## 5. Required reconciliation cadence

Use the IANA timezone Europe/Belgrade for operational scheduling; persist all event timestamps in UTC and display local time with the timezone label.

Two joint reconciliations every day:
- Morning cycle: 08:00 Europe/Belgrade.
- Evening cycle: 20:00 Europe/Belgrade.

Required joint participants for each cycle:
- Internal Control officer — leads the comparison and records findings.
- Security officer — checks integrity, access, anomalies, and evidence chain.
- Censor / standards officer — checks legal, safety, privacy, and restricted-content handling; this role does not silently alter or suppress source records.
- Editor — checks editorial state, corrections, source attribution, and publication/delivery status.

All four roles must be represented in the reconciliation record. If one is unavailable, mark the cycle PARTIAL / ROLE ABSENT, identify the missing role, and create a follow-up; do not represent it as a complete joint audit.

Once daily, after the evening joint cycle, the Minister performs a separate ministerial review (target 20:30 Europe/Belgrade). The Minister reviews both daily reconciliation reports, unresolved discrepancies, overdue follow-ups, and delivery failures, then records ACKNOWLEDGED, TASKED, ESCALATED, or RETURNED. This review is separate from and does not replace the two joint reconciliations.

Schedule times are policy targets. They become operational only after a scheduler, task assignment mechanism, journal adapters, and successful run evidence are implemented. Missed runs must be recorded as MISSED, not silently skipped.

## 6. Ministry work allocation

The Minister assigns named/registered staff identities (not invented placeholder people) to role-based work queues:
- Intake & Source Registry: feed health, source ownership, source metadata.
- Research & Verification: independent corroboration, evidence dossier, date and claim checks.
- Editorial Desk: relevance, context, attribution, language, corrections.
- Rights & Compliance: source permissions, image/media rights, restrictions.
- Routing & Application Liaison: subscription rules, delivery acknowledgements, failed deliveries.
- Internal Control: twice-daily journal comparison and discrepancy tickets.
- Security: integrity, access, anomaly and provenance checks.
- Censor / Standards: legal, safety, privacy, sensitive-content review.
- Editor: editorial presence and sign-off in each joint reconciliation.
- Minister: final governance decisions, daily ministerial review, escalation and workload balancing.

Assignments must include task ID, accountable role/agent, scope, due time, required evidence, dependency, status, and result. No work is attributed to a staff member unless a registered identity actually performed or acknowledged it. Workload distribution is based on registered capacity and skill metadata; the Minister may reassign work, but assignment history remains immutable.

## 7. Discrepancy handling and escalation

Severity:
- P0: suspected journal tampering, unauthorized publication/routing, credential compromise, or evidence-chain break. Freeze affected delivery path; preserve evidence; notify Security and Minister immediately.
- P1: wrong or unsupported verification, rights violation, material correction/retraction not propagated, or repeated delivery/acknowledgement failure. Hold affected item/destination and assign urgent review.
- P2: missed reconciliation, stale feed, incomplete role attendance, delayed task, or non-material metadata mismatch. Create a tracked task with due time.
- P3: cosmetic classification or non-blocking metadata issue. Queue for routine correction.

Do not automatically sanction people or infer intent from system anomalies. Human review is required for consequential decisions.

## 8. Audit event model

Every stage emits an append-only event with actor, role, timestamp, task, object, prior state, new state, reason, evidence references, and correlation ID. Corrections append a superseding event. Audit exports should be hash-linked or signed where the platform supports it. Access to journals and reconciliation snapshots is least-privilege and read-only by default.

## 9. Implementation sequence and acceptance criteria

Phase A — contracts and inventory:
- document the desk taxonomy, state machine, role registry, subscription registry, local journal contract, and reconciliation schedule;
- inventory current Shared Newsroom tables/routes, Ministry task/role model, calendar/timer interfaces, and each application's journal export capability.

Phase B — central review and routing:
- persist explicit review decisions and evidence links;
- add destination subscription registry, idempotent delivery queue, retry handling, and acknowledgements;
- keep monitor-only and approved delivery APIs separate.

Phase C — journal adapters and reconciliation:
- define a read-only journal export contract for each application;
- ingest immutable snapshots and compare sequence/hash/task/timer references;
- produce two daily joint reconciliation reports and one daily ministerial review record;
- create follow-up tasks for gaps without editing source journals.

Phase D — controlled rollout:
- test in a non-production environment with synthetic records;
- verify that unverified items never cross the approved route;
- verify that duplicate retries do not duplicate delivery;
- verify that a missing role makes the joint audit partial;
- verify that missing evidence is not treated as proof of misconduct;
- obtain explicit human approval before enabling production routing or scheduled audits.

## 10. Current implementation boundary

This document defines the required operating contract. It does not claim that ministerial work allocation, application subscription routing, journal adapters, twice-daily reconciliation jobs, or the daily minister review are already implemented or running. Existing Shared Newsroom intake and the DIL monitor bridge are not equivalent to this full governed workflow. Implementation must be delivered in tested increments and verified from runtime evidence before any feature is described as active.


## 11. Ecosystem-wide thematic intelligence catalogue

The central Shared Newsroom maintains a platform-wide catalogue of thematic desks covering every TRAMPILLERA application that contains, or may later contain, a news, intelligence, market-monitoring, or research block. The catalogue is broader than the currently active feeds of any one application.

This is a federated catalogue of thematic capabilities, not a requirement to install every news channel in every application. Each desk has:
- stable desk ID, human-readable name, scope, taxonomy version, and owner role;
- topic definitions, inclusion/exclusion rules, synonyms, languages, regions, and entity/topic tags;
- registered sources and source health/last-success metadata;
- source licensing/terms and allowed-use notes;
- supported content types (news, official notices, market data, research, product releases, datasets, analysis);
- verification requirements and risk class;
- potential application consumers and subscription state (AVAILABLE, ACTIVE, PAUSED, NOT_APPROVED);
- last collected, last reviewed, and last ministerial status timestamps.

The Minister's overview must show the entire catalogue, including desks with no active feeds, no current subscribers, paused sources, and known coverage gaps. “Available in catalogue” must never be presented as “currently collected”, “verified”, or “live”.

Illustrative ecosystem coverage (not an exhaustive fixed list):
- DEFENCE INDUSTRY LIVE: defence procurement, armed forces, maritime security, naval shipbuilding, aerospace, military aviation, space/security, defence technology, industrial capacity, contracts, budgets, supply chains, and regional security.
- LUXIMMO / real-estate applications: property listings, transaction and rental markets, prices, yields, supply, demand, construction, permits, mortgage/finance conditions, infrastructure, demographics, regional market indicators, and luxury assets where relevant.
- Gaming and interactive entertainment applications: new games, release dates, studios/publishers, platforms, patches, esports, game engines, graphics technologies, VR/AR, consoles, PC components, handhelds, peripherals, and gaming devices.
- Technology and innovation applications: AI, software, open source, semiconductors, robotics, cybersecurity, networks, energy systems, and research.
- Media and culture applications: film, television, music, publishing, creator economy, festivals, rights, distribution, and cultural policy.
- Other application-specific domains: created as new desks through the same governed catalogue process.

A single source or story may be relevant to multiple desks. Use shared canonical records and explicit multi-desk classification rather than copying untracked independent records into every section. Application-specific editorial adaptations may be separate derived records linked to the same canonical source dossier.

## 12. Dormant channels, on-demand activation, and application deployment

News channels and source connectors may remain uninstalled or inactive in individual applications. The Ministry nevertheless keeps their catalogue definitions, source candidates, terms, health history, verification rules, and activation prerequisites available for review.

When an operator requests a new thematic news capability, the request enters a ministerial change proposal:
1. Operator / superior authority issues a scoped instruction or authorizes a proposal.
2. Ministry checks the request against the global thematic catalogue and existing application capabilities.
3. Research, editorial, rights, security, and technical roles assess source availability, licensing, privacy, risk, cost, and operational impact.
4. Minister prepares the routing/application proposal: target application, desk subscriptions, source set, user-facing placement, review gates, staffing, journal adapter, retention, and rollback plan.
5. The proposal is submitted to the operator / superior authority for approval where required by the instruction hierarchy.
6. Only after the required approval does the technical team implement and test the new news block or application integration.
7. The Minister verifies deployment evidence, source status, audit logging, and routing behaviour; the operator's authorized acceptance is recorded before public activation.

The Ministry may recommend and prepare work, but it cannot promote its own proposal into an operator order. The Minister cannot bypass the superior authority's approval boundary or grant itself additional authority.

Every activation has a change ID, originating instruction/approval reference, scope, affected applications, approved budget/resources (if applicable), code revision, test evidence, deployment record, rollback path, and acceptance record. If approval is absent, status remains PROPOSED / AWAITING_OPERATOR_AUTHORIZATION and no production change is made.

## 13. Ministry command overview and situational awareness

The Ministry dashboard is the control-room view of the whole news/intelligence ecosystem. It should expose, at minimum:
- all thematic desks and their current lifecycle state;
- all registered sources, source health, last successful collection, freshness, and failures;
- active, paused, dormant, and proposed application subscriptions;
- incoming volume, verification backlog, editorial/rights backlog, approved queue, holds, corrections, and retractions;
- routing deliveries, retries, acknowledgements, destination freshness, and failures;
- application journal connectivity and last received snapshot;
- upcoming and completed reconciliation cycles, role attendance, unresolved discrepancies, and ministerial decisions;
- operator instructions, pending approvals, change proposals, and deployment/rollback status.

The Minister must be able to see what exists even when a source is not installed in an application, and to distinguish catalogue capability from configured connector, successful collection, verified material, approved routing, and public publication. Dashboard counts must be derived from persisted records and carry an “as of” timestamp; simulated or inferred activity must not be shown as completed work.

The Ministry's situational awareness is ecosystem-wide, while each application retains local editorial control and its own journal. The operator / superior authority remains the source of higher-level mandates and approvals.


## 14. Ministry organizational hierarchy and separation of powers

The Ministry is a federated operating organization, not a single editorial team and not an unrestricted autonomous authority. Its hierarchy provides accountability and continuity while preserving independent review gates.

### 14.1 Authority levels

1. **Operator / Superior Authority**
   - Sets the mandate, strategic priorities, resource limits, and reserved approval boundaries.
   - Issues or authorizes material change instructions, new application activations, and exceptional policy changes.
   - Receives escalations and may accept or reject ministerial proposals.
   - Does not need to perform routine newsroom operations.

2. **Minister / JARVISER Orchestrator**
   - Maintains the ecosystem-wide operational picture and assigns work to registered roles.
   - Coordinates deputies, directorates, thematic desks, and application liaisons.
   - Balances workloads, resolves routine cross-unit conflicts, monitors deadlines, and issues ministerial decisions within delegated authority.
   - Cannot approve its own request for expanded authority, bypass required verification/rights/editorial gates, alter application-local journals, or convert a proposal into an operator instruction.

3. **Deputy Ministers / Central Coordination**
   - Deputy for Operations and Newsroom Delivery: intake, research, editorial production, desk coordination, routing readiness.
   - Deputy for Governance, Assurance and Resilience: internal control, security, standards/compliance, journal reconciliation, continuity and incident coordination.
   - Deputy for Technology and Ecosystem Integration: platform engineering, source connectors, application adapters, data contracts, observability and recovery.
   - A deputy acts only within a written delegation scope and records the acting period, reason, and decisions. Deputy roles do not combine incompatible approval gates for the same item.

4. **Directorates / Central Services**
   - Manage specialist functions across all thematic desks and applications.
   - Own procedures, staff capability profiles, service levels, quality metrics, and escalation queues.
   - May coordinate shared specialists without taking ownership away from the relevant desk or application.

5. **Thematic Departments / News Desks**
   - Own domain classification, subject expertise, source coverage, analysis and desk-specific editorial preparation.
   - Can serve multiple applications through explicit subscriptions.
   - Do not independently authorize publication or bypass the central review gates.

6. **Working Groups / Registered Staff and Agents**
   - Execute scoped tasks with a named registered identity, role, due time, dependencies, and required evidence.
   - Can request assistance or escalation; they cannot silently reassign accountability or mark another role's gate as passed.

### 14.2 Central directorates and their remit

**A. Office of the Minister / Secretariat**
- Ministerial agenda, task register, decision register, incoming operator instructions, deadlines, meeting records and escalations.
- Maintains the authoritative map of organizational roles and delegations.
- Tracks decisions; does not verify stories or certify its own control findings.

**B. Operations and Newsroom Directorate**
- Intake and Source Registry Unit.
- Research and Verification Directorate.
- Editorial Standards and Production Directorate.
- Thematic Desk Coordination Unit.
- Routing and Application Liaison Unit.
- Translation, Localization and Accessibility Unit.
- Corrections, Retractions and Follow-up Unit.

**C. Governance, Assurance and Resilience Directorate**
- Internal Control and Audit Unit.
- Security, Integrity and Access Control Unit.
- Standards, Legal, Privacy and Restricted-Content Review Unit (the internal “censor” function is a standards/safety gate, not authority to falsify or silently erase source records).
- Rights, Licensing and Attribution Unit.
- Continuity, Incident and Recovery Unit.
- Journal Reconciliation Unit.

**D. Technology and Ecosystem Integration Directorate**
- Newsroom Platform and Data Contracts Unit.
- Feed and Source Connector Engineering Unit.
- Application Integration and Subscription Registry Unit.
- Reliability, Monitoring and Release Engineering Unit.
- Backup, Restore and Rollback Unit.
- AI/Automation Governance Unit.

**E. Research, Intelligence and Strategic Analysis Directorate**
- Cross-domain Research and Foresight Unit.
- Data, Statistics and Market Intelligence Unit.
- Geopolitical and Regional Analysis Unit.
- Methodology and Evidence Quality Unit.
- Scenario and Risk Analysis Unit.
- Analysis must label facts, estimates, hypotheses and forecasts separately.

**F. Administration and Capability Directorate**
- Registered Staff and Agent Registry.
- Skills, Training and Qualification Unit.
- Capacity and Workload Planning Unit.
- Documentation and Knowledge Management Unit.
- Procurement/Cost and Resource Planning Unit (proposal and tracking only within operator-approved limits).

### 14.3 Thematic departments and ecosystem coverage

The following are standing catalogue departments. A department may be active, dormant, or proposed; the organizational definition does not imply that feeds, staff, or application modules are already deployed.

1. **Defence, Security and Strategic Industry**
   - Armed forces and public defence policy; procurement and contracts; maritime security; naval construction; aerospace and military aviation; space and security; defence electronics and systems; industrial production; supply chains; budgets and defence markets; regional security.
   - Primary consumer: DEFENCE INDUSTRY LIVE. Cross-tags may route suitable material to technology, industry, energy or regional analysis desks.

2. **Real Estate, Construction and Urban Systems**
   - Listings and supply; transaction and rental markets; prices, yields and affordability; developers and construction; permits and planning; mortgages and finance; infrastructure and transport; demographics; regional comparisons; luxury property and related assets.
   - Primary consumer: LUXIMMO and related real-estate workspaces.

3. **Gaming and Interactive Entertainment**
   - Game releases and studios; publishers and platforms; patches and live services; esports; engines and graphics; VR/AR; consoles and handhelds; PC hardware; peripherals and gaming devices; creator and distribution ecosystems.
   - Consumers: gaming applications and relevant technology/media desks.

4. **Technology, AI and Digital Infrastructure**
   - AI and models; software and open source; semiconductors; robotics; cybersecurity; networks and cloud; developer tools; operating systems; data infrastructure; digital policy.
   - Consumers: technology applications and cross-domain technical desks.

5. **Economy, Finance and Industry**
   - Macroeconomic indicators; public company and sector developments; manufacturing; trade; logistics; energy markets; investment and financing conditions; labour and productivity.
   - Consumer applications subscribe only to relevant subtopics and approved data types.

6. **Energy, Climate and Infrastructure**
   - Power generation and grids; renewables; storage; fuels; climate and environmental indicators; transport, ports, water and critical infrastructure; resilience and major projects.

7. **Science, Research and Education**
   - Scientific publications; universities and laboratories; public research funding; patents and technology transfer; education systems; research policy; reproducibility and evidence quality.

8. **Media, Film, Music and Creator Economy**
   - Film and television; music and publishing; festivals; creator platforms; production technology; rights and licensing; distribution; media policy and documented restrictions.

9. **Society, Public Policy and Regional Affairs**
   - Public institutions; laws and regulation; elections and policy (factual, sourced coverage); demographics; health and education policy (without exposing private personal data); regional and international developments.

10. **Transport, Mobility and Logistics**
    - Aviation, rail, road, shipping, ports, logistics networks, mobility technology, fleet markets, public transport and supply-chain disruptions.

11. **Culture, Travel and Lifestyle**
    - Cultural heritage; tourism; hospitality; design; architecture; food systems; events and destination intelligence, subject to each application's scope.

12. **Cross-Domain Emerging Topics**
    - Temporary desks for new sectors or emerging events. Each has an owner, scope, expiry/review date, source and evidence policy, and explicit consumer subscriptions. It is not a permanent catch-all queue.

A single canonical item may carry several thematic tags. The responsible primary desk owns its dossier; secondary desks may add scoped analysis or application-specific derivatives, each linked to the canonical record and its provenance.

### 14.4 Independent review gates and incompatible duties

For each item, the system records separate accountable identities for:
- source intake / collection;
- research and verification;
- rights and attribution;
- standards, safety and privacy review;
- editorial review;
- ministerial routing decision;
- destination application acceptance / publication, where applicable.

Where staffing is limited, a person or agent may temporarily cover multiple routine duties only if policy permits and the conflict is explicitly recorded. The same identity must not be the sole verifier and sole final approver of the same material. A P0/P1 security or integrity incident must not be investigated and closed solely by the person or agent whose action is under review. Missing independent coverage means HOLD or PARTIAL, not automatic approval.

### 14.5 Work allocation contract

Every assignment must contain:
- immutable task ID and parent work-order ID;
- originating mandate or approved operational objective;
- owning directorate, department, desk and destination application (if any);
- accountable registered role and assigned identity/agent ID;
- optional supporting roles, each with a bounded contribution;
- priority and severity, due time and time zone;
- required inputs, dependencies, expected output and evidence checklist;
- permission scope and prohibited actions;
- current state, attempt count, blocker, handoff and escalation path;
- completion result and reviewer decision.

The Minister assigns work to role queues first and to available registered identities second. Assignment selection considers qualifications, permissions, availability, current workload and continuity coverage. No identity is fabricated to fill a vacant post. Vacancies remain visible as UNSTAFFED; work is held, reduced in scope or reassigned to a qualified deputy.

### 14.6 Controlled flexibility and exception handling

The organization uses bounded exceptions rather than rigid all-or-nothing workflows:
- A deputy may act for an unavailable director within a predeclared delegation and time window.
- A neighboring desk may provide temporary support without changing the accountable owner.
- A lower-risk task may proceed with a documented PARTIAL review if the missing gate is not mandatory for that task; publication, rights-sensitive delivery and high-risk material remain blocked until all mandatory gates pass.
- An emergency HOLD, destination isolation or source pause may be applied immediately by authorized security/operations roles; restoration requires a second-person review and a recorded reason.
- If the Minister is unavailable, the designated acting minister may maintain routine operations within delegated authority. Operator-reserved decisions remain pending.
- If the central orchestrator is unavailable, local applications continue their own permitted work and journals. They queue outbound events and delivery requests; they do not bypass verification or publication gates.
- Every exception has an exception ID, reason, scope, authorizing role, start/expiry, affected records, compensating controls and post-event review.
- Expired exceptions close automatically to the safer state (HOLD / PAUSED / NEEDS_REVIEW), never to APPROVED.

### 14.7 Continuity and anti-paralysis rules

- No single person, agent, service or database process is the only path for ordinary intake, review, or journal capture.
- Critical functions have a primary owner and at least one qualified alternate role; the alternate's identity must be registered before activation.
- Queues are durable and retryable; retries are idempotent and preserve original task and event IDs.
- Failure of one thematic desk must not stop unrelated desks.
- Failure of the central routing service must not erase application-local journals or prevent local read-only access to previously approved material.
- On central outage, applications may continue collecting into local quarantine/UNVERIFIED queues if their local policy permits; no new central approval is inferred.
- Recovery replays queued events with deduplication and records replay outcomes.
- Daily operational status distinguishes RUNNING, DEGRADED, PAUSED, BLOCKED and UNKNOWN. UNKNOWN is never rendered as healthy.
- A continuity drill must test deputy substitution, isolated desk failure, central routing outage, duplicate replay, missing evidence, and safe rollback before production activation.

## 15. Organizational implementation boundary

The hierarchy and remit map are the proposed governance model. Phase 1 now has an executable implementation in this branch:
- Versioned SQL migration `0021_ministry_organization_and_work_queue.sql` seeds 29 organizational units and 19 role queues, all in REGISTERED state.
- The migration creates explicit employee-to-role assignments, role-queue work orders, and append-only work-order event history.
- Authenticated administrator APIs expose the registry, create role-queue tasks, register staff-to-role assignments, explicitly assign queued tasks to qualified staff, and enforce bounded task-state transitions.
- The Ministry dashboard renders the registry, vacancies, role queues, and a role-queue task creation desk.
- CI tests cover route authorization, no invented staff, role-matched assignment, invalid state transitions, event immutability, catalogue seeds and dashboard script syntax.

This implementation does not create real staff identities, appoint agents, grant application permissions, activate feeds, or activate the twice-daily journal audits. The existing 170 modeled positions remain a separate legacy staffing plan until explicitly reconciled with the new registry. The new 29-unit/19-role catalogue is not a claim that the 170 model positions have been migrated or filled.

The branch and PR are not production. No production database migration, Render service configuration, or deployment is performed by these commits. The next implementation stages are: employee-facing work-order execution with scoped permissions; independent review-gate workflows; scheduled journal reconciliation with durable run records and missed-run handling; and controlled application subscriptions/routing. Each stage must be tested in CI and an isolated environment before any operator-authorized production activation.
