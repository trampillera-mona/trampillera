# JARVISER Multimodal Registry Foundation

Status: **schema and integration contract**. This change establishes governed records only. It does not activate connectors, fetch remote media, run workers, call AI providers, or publish content.

## Design boundary

The existing JARVISER Source Registry remains canonical:
- `jarviser_sources` owns publisher identity, source trust, rights, allowed uses and visibility.
- `jarviser_documents` owns captured textual evidence and its verification lifecycle.
- `jarviser_claims` and `jarviser_claim_evidence` own extracted claims and evidence relationships.
- `jarviser_intelligence_events` remains the audit event stream.

The new tables extend those records. They do not create a parallel source catalogue or replace document/claim identifiers.

## Added records

| Record | Purpose |
|---|---|
| `jarviser_source_connectors` | Versioned connector registration linked to a source. Store only a secret reference, never credentials. |
| `jarviser_intake_jobs` | Idempotent intake queue record, trigger, lifecycle, retry timing and resulting document link. |
| `jarviser_media_assets` | Video/audio/image/transcript/caption/frame metadata and rights snapshot; media bytes live in separately governed storage. |
| `jarviser_extraction_runs` | Reproducible model/provider execution provenance, input hash, modality and output schema version. |
| `jarviser_media_segments` | Timestamped transcript, caption, OCR, frame and scene evidence. |
| `jarviser_quality_assessments` | Versioned multidimensional assessment with explicit limitations and review state. |
| `jarviser_contradiction_groups` + `jarviser_contradiction_claims` | Human-reviewable clusters of related claims and their support/contradiction/context relationships. |

## Connector contract

A connector is eligible to run only when its linked source is `ACTIVE`, its rights are `APPROVED`, and its allowed-use policy permits the requested operation. Connector status is an additional gate, not an override. Initial connector types are `OFFICIAL_API`, `AUTHORIZED_FEED`, and `USER_PROVIDED`.

A connector adapter must:
1. declare a stable key and adapter version;
2. use documented APIs, authorized feeds, or user-provided material only;
3. emit normalized item metadata and a stable external item key;
4. use an idempotency key for each intake item;
5. preserve the original source URL, source identity, timestamps and content hash;
6. report bounded error codes, retry safely, and never log secrets or unrestricted payloads;
7. create or link a document/media asset without promoting verification status.

`credential_ref` points to a separately managed secret. Credentials and access tokens must never be stored in connector `config`, cursor state, job metadata, or audit details.

## Intake lifecycle

`QUEUED → RUNNING → COMPLETED` is the normal path. Transient failures may move to `RETRY_WAIT`; terminal outcomes are `REJECTED`, `FAILED`, or `CANCELLED`. A job is not evidence verification. Deduplication uses source identity, external item identity and/or content hash; retries must not create duplicate documents.

## Multimodal provenance

Every extraction run records provider, model name/version, prompt version, output schema version and input hash. Every segment references the extraction run and media asset and stores offsets in milliseconds. Timestamps refer to the original media timeline; transformations must not silently reset them.

Raw media is not stored in these tables. `storage_ref` is an opaque pointer to a separately permissioned storage layer. Asset rights snapshots are retained for audit but current source rights must also be checked at use time.

## Quality and contradiction policy

Quality is represented as named dimensions in `dimensions`, not a single authoritative score. A versioned assessor may evaluate provenance completeness, source reliability, content clarity, evidence strength, independence, internal consistency, recency, and technical quality. Each dimension must carry its own value/scale and rationale in the producer contract. Missing information is `unknown`, not zero.

A source's trust tier is not proof that a particular claim is true. A model's confidence is not verification. Contradictions remain explicit, preserve competing claims and evidence, and are not auto-resolved by majority vote or model preference.

## Human authority and publication

All newly captured documents begin unverified under the existing pipeline. Assessment and extraction never promote a document or claim to `VERIFIED`. Contradiction resolution requires a recorded human reviewer. No connector, worker, model or assessment grants publication permission. Existing rights and publication gates remain authoritative.

## Not implemented by this foundation

- Live connector adapters or external video-provider integrations.
- Scheduled polling, queue workers, media downloads or transcoding.
- Speech recognition, OCR, frame sampling or multimodal model calls.
- Automatic claim extraction, quality scoring or contradiction resolution.
- A user-facing Multimodal Desk.

Those are subsequent implementation stages and require their own reviewed PRs, tests, secrets, resource budgets and deployment decisions.
