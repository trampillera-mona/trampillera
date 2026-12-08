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
