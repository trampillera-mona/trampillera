# TRAMPILLERA Architecture & Knowledge Registry v1.0

**Status:** DOCUMENTED — initial registry structure and seed records  
**Version:** 1.0  
**Repository:** `trampillera-mona/trampillera`  
**Branch:** `docs/trampillera-architecture-knowledge-registry-v1`  
**Purpose:** Preserve selected, reusable technical knowledge so it can be found, evaluated, extended, adapted, or retired without treating every conversation or reference as a permanent requirement.

## 1. Operating principle

TRAMPILLERA does not need to archive everything. It needs a curated, traceable body of knowledge.

Capture an item when it has one or more of these properties:

- reusable architecture, interface, protocol, data model, workflow, or operational practice;
- a credible source or clearly attributed original proposal;
- material relevance to an existing or planned TRAMPILLERA capability;
- likely value for future extension, integration, maintenance, risk reduction, or comparison;
- a decision or constraint that would be costly to rediscover.

Do not promote casual discussion, duplicate material, unsupported claims, transient troubleshooting noise, or speculative concepts into the registry by default. Keep potentially useful but immature ideas in a clearly marked candidate state, or leave them in their original conversation/source until there is a reason to curate them.

**The registry is an index and governance layer, not a dump of source material.** Detailed specifications remain in their own documents. Preserve original source links and, where rights and practical access permit, a separate verbatim source copy when exact wording matters.

## 2. Record lifecycle and evidence labels

| Label | Meaning |
|---|---|
| CANDIDATE | Worth considering; not yet accepted as a reusable reference. |
| ACCEPTED_REFERENCE | Curated reference approved for future design/review use; not an implementation commitment. |
| PROPOSED | A possible TRAMPILLERA design or application has been described. |
| IN_PROGRESS | Implementation work has started and is identifiable. |
| IMPLEMENTED | Code/configuration exists in a named version or environment; runtime success is not implied. |
| TESTED | A defined test was run and its result recorded. |
| VERIFIED | The stated capability passed an appropriate verification with evidence and scope. |
| DEPRECATED | Retained for history, but no longer recommended for new work. |
| REJECTED | Reviewed and not adopted; rationale retained to avoid repeating the same evaluation. |
| UNKNOWN | Available evidence is insufficient to determine the state. |

Do not collapse these labels into a single vague “done” state. A source can be an ACCEPTED_REFERENCE while a proposed use remains PROPOSED or NOT IMPLEMENTED.

## 3. Required record fields

Each curated record should include:

| Field | Purpose |
|---|---|
| Registry ID | Stable identifier, never reused; e.g. `ARC-MEDIA-001`. |
| Title | Short descriptive name. |
| Domain | Media, AI, identity, security, spatial, data, infrastructure, governance, etc. |
| Record type | Source reference, architecture, protocol, pattern, decision, implementation, test, incident, or constraint. |
| Origin | Person/organization/project that supplied or published the material. |
| Source | Original URL, repository path, document, conversation reference, or explicitly “user-supplied”. |
| Version/date | Source version and known publication or capture date. Unknown dates stay unknown. |
| Summary | Concise description of the reusable substance, not a substitute for the source. |
| Reuse value | What future work this may help with. |
| Applicability | Ecosystem-wide, selected products, or a named module; explain boundaries. |
| Dependencies | Required systems, protocols, data, services, skills, or decisions. |
| Risks/limitations | Security, rights, cost, operational, compatibility, evidence, and maintenance concerns. |
| Status | One of the labels in Section 2, with a separate implementation status where needed. |
| Evidence | Test IDs, commit, file path, deployment, logs, measurements, approvals, or “none recorded”. |
| Owner/reviewer | Responsible human or team; do not invent an assignment. |
| Related records | IDs of connected records and decisions. |
| Change history | Date, change, reason, and evidence. |

Unknown values must be written as **UNKNOWN** or **NOT RECORDED**, not inferred.

## 4. Initial registry entries

### ARC-MEDIA-001 — Distributed media contribution, processing and delivery architecture

- **Domain:** Media infrastructure / broadcast / streaming
- **Record type:** User-supplied architecture reference
- **Origin:** GaZDaS material supplied in conversation; source references are preserved in the companion reference document.
- **Source document:** `docs/architecture/DIL_BROADCAST_DISTRIBUTED_MEDIA_PIPELINE_GAZDAS_REFERENCE_v1.0.md`
- **Summary:** Distributed contribution and ingest; SRT, RTMP/RTMPS, RIST, WebRTC and IP transport; validation and normalization; transcoding and packaging; HLS/DASH/CMAF and adaptive profiles; multi-camera/session models; scheduling and lifecycle; master/derivative storage; origin/CDN/edge delivery; observability; access control; resilience; and AI-assisted transcription, subtitles and media quality checks.
- **Reuse value:** Reference architecture for DIL TV & Radio Live and other TRAMPILLERA media workflows where distributed capture, live production, VOD, archives, or multi-site delivery are relevant.
- **Applicability:** DIL broadcast first; reusable by other media products after checking their requirements. Not automatically applicable to every TRAMPILLERA module.
- **Dependencies:** Network and contribution design; encoder/decoder compatibility; ingest and processing capacity; storage; origin/CDN; identity and access control; rights/consent; operations and monitoring.
- **Risks/limitations:** Bandwidth and compute cost; protocol interoperability; latency; security of contribution links and keys; content rights; regional availability; operational complexity. Professional ST 2110/PTP is a specialist studio option, not a default requirement.
- **Status:** ACCEPTED_REFERENCE. Implementation status: NOT VERIFIED / NOT CLAIMED.
- **Evidence boundary:** The reference document explicitly does not prove production ingest, SRT/RTMPS/RIST/WebRTC operation, transcoding/packaging, HLS/DASH origin/CDN, multi-camera switching, production scheduling, redundancy/DR, or JARVISER integration.
- **Related records:** Existing TRAMPILLERA media architecture and module inventory; DIL broadcast platform specifications.

### ARC-GOV-001 — Evidence-first status and release discipline

- **Domain:** Governance / engineering operations
- **Record type:** Platform-wide engineering constraint
- **Origin:** TRAMPILLERA project principles and existing provenance/release documentation.
- **Source:** `docs/governance/TRAMPILLERA_PROVENANCE_RELEASE_PROCEDURE_v1.0.md`; `docs/architecture/TRAMPILLERA_MEDIA_MODULE_INVENTORY_v1.0.md`
- **Summary:** Separate documented, proposed, implemented, tested, and verified states. Record source commit, deployment identity, test outcome, evidence, and rollback point. Do not report simulated or UI-only behavior as a working production capability.
- **Reuse value:** Applies across products to prevent false success claims and make maintenance/release decisions auditable.
- **Applicability:** Ecosystem-wide, with product-specific verification criteria.
- **Dependencies:** Git history, deployment identity, test evidence, event/audit records, human review.
- **Status:** ACCEPTED_REFERENCE. Enforcement maturity varies by application and must be assessed separately.
- **Evidence boundary:** A documented procedure does not prove that every product currently follows it.

### ARC-REG-001 — Existing module inventory as the capability baseline

- **Domain:** Architecture governance / module registry
- **Record type:** Existing architecture inventory
- **Source:** `docs/architecture/TRAMPILLERA_MEDIA_MODULE_INVENTORY_v1.0.md`
- **Summary:** Records module and capability status, source evidence, current boundaries, recommended next actions, API map, and verification checklist.
- **Reuse value:** Baseline for avoiding duplicate modules and distinguishing registry presence from runtime capability.
- **Applicability:** TRAMPILLERA platform and product modules covered by the inventory.
- **Status:** ACCEPTED_REFERENCE; dated source baseline. Review/update before using it as a current runtime snapshot.

## 5. Source preservation and provenance rules

1. Preserve the original source URL or exact repository/document location whenever available.
2. Attribute user-supplied material as user-supplied; do not invent a publisher, author, date, license, or endorsement.
3. Keep a concise curated summary in the registry and a detailed technical treatment in a separate domain document.
4. Preserve verbatim source text separately only when exact wording is important and storage/rights permit it. A paraphrase is not a verbatim archive.
5. Record the source version/date when known. If a live webpage may change, note the retrieval date and retain a lawful snapshot where appropriate.
6. Separate source statements, TRAMPILLERA analysis, design proposals, implementation evidence, and human decisions.
7. Do not treat a press release, vendor claim, model output, or user-provided assertion as independent verification.
8. Record corrections and superseding versions; do not silently erase decision history.

## 6. Reuse and adaptation workflow

1. **Capture:** Identify a potentially reusable source or decision.
2. **Triage:** Check relevance, provenance, duplication, rights, maturity, and likely future value.
3. **Curate:** Assign an ID, concise summary, applicability, dependencies, limitations, and status.
4. **Link:** Connect the record to the detailed document, code, module, issue, or decision.
5. **Evaluate for a task:** Re-check current requirements, compatibility, security, costs, and evidence before reuse.
6. **Adapt:** Create a product-specific proposal or implementation issue; do not silently turn a reference into a requirement.
7. **Verify:** Record tests and deployment evidence separately.
8. **Maintain:** Review records when their source, dependency, implementation, or product context changes.

## 7. JARVISER and OLAMAQ integration boundary

The registry is designed to become a discoverable knowledge source for JARVISER. This document alone does **not** connect, index, ingest, or synchronize it with a running JARVISER instance.

A future integration should expose read-only, versioned records and support:
- search by ID, domain, source, status, product, dependency, and keyword;
- retrieval of the canonical document and source provenance;
- explicit distinction between reference material and executable instructions;
- access controls and audit events for edits, approvals, and use;
- human approval before a registry record becomes an implementation task or changes a live system.

OLAMAQ may later support indexing, dependency analysis, storage, and processing, subject to its own verified interfaces and permissions. It must not silently convert retrieved content into actions.

## 8. Maintenance and governance

- The registry index should remain compact; detailed designs belong in linked documents.
- Assign stable IDs and never recycle them.
- Prefer additive, reviewable changes in Git.
- Record the commit SHA for every registry update.
- Do not deploy this documentation change to Render; it is repository documentation only.
- Do not modify application code, database schemas, secrets, or infrastructure as part of registry curation.
- Review stale records when their linked source or implementation changes.
- Keep the human decision-maker explicit for adoption, security-sensitive use, publication, and production changes.

## 9. Initial related documents

- `docs/architecture/TRAMPILLERA_MEDIA_MODULE_INVENTORY_v1.0.md`
- `docs/architecture/TRAMPILLERA_UNIFIED_MEDIA_PLATFORM_ARCHITECTURE_v1.0.md`
- `docs/architecture/DIL_BROADCAST_DISTRIBUTED_MEDIA_PIPELINE_GAZDAS_REFERENCE_v1.0.md`
- `docs/governance/TRAMPILLERA_ECOSYSTEM_ACTION_PLAN_v1.0.md`
- `docs/governance/TRAMPILLERA_PROVENANCE_RELEASE_PROCEDURE_v1.0.md`

## 10. Change log

| Version | Change |
|---|---|
| 1.0 | Initial curated registry structure and seed entries for distributed media architecture, evidence-first governance, and the existing module inventory. |

---
**Governing principle:** Preserve what can be reused, retain where it came from, state what is known and unknown, and never confuse stored knowledge with implemented capability.
