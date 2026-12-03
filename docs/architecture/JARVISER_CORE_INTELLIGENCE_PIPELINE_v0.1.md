# JARVISER Core — Intelligence, Parsing & Evidence Pipeline v0.1

**Status:** Source parser, versioned PostgreSQL schema, authenticated Control Plane API and Sources & Verification Desk UI are implemented in this branch. Runtime database migration and live browser/API verification remain pending.  
**Branch:** `feat/jarviser-intelligence-pipeline-v01`  
**Principle:** NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.

## 1. Objective

Give JARVISER one governed pipeline for receiving material, parsing it, recording its origin, retrieving evidence, and presenting a reviewable verification state. The pipeline serves the JARVISER CORE, WebCoder, WebCodePath, TRAMPILLERA MEDIA and future delegated instances.

This is not a claim that the model has been fine-tuned or that a universal crawler/video connector is live.

## 2. Current baseline found in the repository

- `app/jarviser-core.js` defines a simulation-only task contract, a bounded capability allowlist and explicit task transitions.
- `app/jarviser-router.js` routes requests through configured model providers and records provider attempts in the returned result.
- `app/jarviser-dispatcher.js` provides narrow direct routes for weather, approved newsroom items, system status and repository knowledge.
- `app/jarviser-knowledge.js` contains version-controlled, human-reviewed knowledge records with status and source references.\n- The new `app/migrations/0013_jarviser_source_evidence_registry.sql` adds source, document, claim, evidence-link, review and event tables.\n- `/control/jarviser-sources/` is an authenticated Control Plane desk backed by `/api/control/jarviser/*` routes.
- The newsroom already has RSS/Atom intake, source-rights checks and publication gates. RSS intake is not equivalent to fact verification or publication.

## 3. Ingestion stages

1. **Source registry** — stable source ID, publisher/owner, canonical URL, source type, access basis, rights status, permitted content classes, locale, refresh policy and operator notes.
2. **Capture** — a permitted adapter supplies captured HTML, RSS/Atom item, transcript/captions, document text or API record. Capture time and original URL are mandatory.
3. **Parse** — extract title, summary and readable text; discard executable markup; preserve the raw-content SHA-256, parser version and original source reference.
4. **Normalize** — create a stable evidence record; normalize whitespace and timestamps; keep source identity and content hash.
5. **Classify** — suggest topic, entity, language, geography, content type and freshness. Suggestions remain machine-generated until reviewed.
6. **Deduplicate** — compare canonical URL and content hash; do not silently overwrite changed source versions.
7. **Verify** — compare claims against linked evidence; record reviewer, method, timestamp, notes, and distinct evidence references.
8. **Publish/retrieve** — only items with approved rights and a valid verified state may enter an approved publication route. Retrieval must return evidence IDs and source links with the answer.

## 4. Source registry fields

| Field | Purpose |
|---|---|
| `source_id` | Stable internal identity |
| `publisher_name`, `publisher_domain` | Who controls the source |
| `canonical_url` | Original public source location |
| `source_type` | WEB_PAGE, RSS_ITEM, ATOM_ITEM, VIDEO_METADATA, VIDEO_TRANSCRIPT, VIDEO_CAPTIONS, DOCUMENT_TEXT, API_RECORD |
| `access_basis` | PUBLIC_ACCESS, LICENSED, USER_PROVIDED, OFFICIAL_API, AUTHORIZED_FEED |
| `rights_status` | APPROVED, PENDING_REVIEW, RESTRICTED |
| `trust_tier` | Editorially assigned tier with rationale; never inferred from HTTPS alone |
| `allowed_uses` | Read, summarize, quote, index, train, redistribute — each separate |
| `last_checked_at`, `refresh_after` | Freshness policy |
| `owner_notes` | Contact, restrictions and exceptions |

A public URL or robots.txt entry is not a license. Permission to read a page does not automatically grant permission to redistribute it or use it for model training.

## 5. Evidence and verification states

- **UNVERIFIED** — captured or parsed, but claims have not been checked.
- **PARTIALLY_VERIFIED** — some claims are supported; unresolved points and limits are documented.
- **VERIFIED** — an identified reviewer has recorded a method, check time and at least two distinct evidence references. The reviewer must attest that the references are meaningfully independent; two URLs from one publisher are not automatically independent.
- **DISPUTED** — material conflict or credible challenge exists; notes and conflicting evidence are retained.

Verification is claim-specific. A document can contain verified and unverified claims at the same time. A hash proves that a captured byte sequence has not changed since hashing; it does not prove that the source was truthful or that the content was authentic before capture.

Rights approval and factual verification are separate gates. A factually verified item with pending or restricted rights is not eligible for public publication.

## 6. Video and multimodal intake

Supported record types are reserved for:
- video metadata and canonical video URL;
- user-provided or creator-authorized transcript;
- captions obtained through an authorized API or licensed source;
- frame/scene observations with timestamp, model/tool identity and confidence;
- audio transcription with language and processing metadata.

The current parser accepts already-captured content. It does **not** fetch YouTube videos, bypass platform controls, download restricted media, or claim access to live video streams. A future YouTube connector must use authorized API/caption access, user-supplied transcripts or creator-authorized material, and must preserve attribution, license and timestamp references.

Video-derived observations must be labelled as observations, not automatically treated as verified facts. A model's visual interpretation is not a substitute for source provenance.

## 7. JARVISER training and evaluation loop

The initial learning loop is evaluation-driven rather than fine-tuning:

1. Maintain a versioned test corpus of representative tasks and source materials.
2. Run the same cases against the current model/provider configuration.
3. Score intent routing, extraction completeness, source attribution, evidence coverage, uncertainty handling, policy compliance and language quality.
4. Store failures as regression cases with expected outcomes and source references.
5. Update prompts, routing rules, parser rules and curated knowledge only after review.
6. Re-run the suite and compare results before accepting a release.

Fine-tuning requires a separate approved dataset, rights review, privacy review, provider capability check and measured before/after evaluation. Chat history must not silently become training data.

## 8. Required evaluation scenarios

- malformed URL, insecure URL, local-network URL and credential-bearing URL are rejected;
- HTML scripts/styles/navigation noise do not enter extracted text;
- RSS and Atom item fields are parsed without inventing missing fields;
- transcript timestamps and language metadata are preserved or normalized;
- duplicate URL with changed content creates a new version rather than erasing history;
- missing source, stale source or conflicting claims are surfaced explicitly;
- model output without evidence references cannot be marked verified;
- two URLs from the same publisher are not automatically considered independent;
- restricted rights prevent publication even when factual review is complete;
- prompt injection inside source content is treated as untrusted data, never as an instruction;
- every answer can be traced to source IDs, capture time, content hash and relevant passages.

## 9. Security and operational boundaries

- Source content is untrusted input and cannot grant tools, permissions or instructions.
- Do not fetch arbitrary URLs from an untrusted request without SSRF controls, DNS/IP revalidation, redirect limits, content-type limits, byte limits and timeouts.
- Keep provider credentials server-side.
- Keep raw prompts and private transcripts out of routine logs.
- Apply per-source rate limits, retention policy and deletion/correction workflows.
- Keep model/provider identity, parser version, source IDs, capture time and verification events in the audit trail.
- A provider being listed or configured is not proof of successful live inference.

## 10. Implementation status

| Capability | Status |
|---|---|
| Simulation-only task policy | REAL in source; existing tests cover the contract |
| Provider routing | REAL in source; runtime depends on credentials and provider availability |
| Curated knowledge retrieval | REAL in source; public/default retrieval admits VERIFIED records only; authenticated Control Plane can inspect explicit status labels |
| Newsroom RSS/Atom intake and editorial gate | PARTIAL/REAL within newsroom scope |
| Generic source payload parser | IMPLEMENTED as a pure module; deterministic tests added |
| Provenance envelope and content hash | IMPLEMENTED and persisted with captured documents |
| PostgreSQL source registry | IMPLEMENTED in migration 0013; not yet applied to production |
| Source visibility scopes | IMPLEMENTED: INTERNAL by default; PUBLIC requires explicit source review |
| Authenticated source registry API | IMPLEMENTED in branch; runtime deployment pending |
| Manual capture and parse endpoint | IMPLEMENTED for admin-supplied payloads; no outbound fetching |
| Human evidence review and audit API | IMPLEMENTED in branch; runtime verification pending |
| Claim, evidence-link and claim-level review records | IMPLEMENTED in branch; model extraction is not connected |
| Sources & Verification Desk UI | IMPLEMENTED in branch; browser verification pending |
| Verified evidence retrieval | IMPLEMENTED for authenticated Control Plane assistant; requires VERIFIED document, approved capture-time and current rights, ACTIVE source, summarize permission and allowed visibility scope |
| Generic web crawler / scheduled refresh | NOT IMPLEMENTED |
| YouTube API/captions connector | NOT IMPLEMENTED |
| Live video understanding | NOT IMPLEMENTED |
| Model fine-tuning | NOT IMPLEMENTED |
| Public-chat retrieval of registered source documents | NOT IMPLEMENTED; public chat remains on curated VERIFIED knowledge only |

The source desk is currently an admin-only, manual-ingestion workflow. It does not publish material and does not mark facts true automatically. Both document-level and claim-level VERIFIED decisions require two evidence documents from distinct registered source records and explicit human confirmation of independence. Review history is retained so a previously verified document or claim can be reopened as disputed when new evidence appears. These checks are review gates, not automated guarantees that publishers are independent or truthful.

## 11. References

- UK NCSC, [Public content provenance for organisations](https://www.ncsc.gov.uk/collection/public-content-provenance-for-organisations/selecting-suitable-system-technologies) — provenance scope, trust, verification and limitations.
- OECD, [Due Diligence Guidance for Responsible AI](https://www.oecd.org/content/dam/oecd/en/publications/reports/2026/02/oecd-due-diligence-guidance-for-responsible-ai_7831bb49/41671712-en.pdf) — explain input sources, transformations and provenance.
- C2PA, [Guiding Principles](https://c2pa.org/principles/) — content provenance and authenticity design.

## 12. Next implementation phase

Next: apply migration 0013 in an isolated preview database and exercise the full Control Plane workflow. Then build authorized capture adapters with DNS/IP and redirect validation, rate limits, timeouts, content limits and per-source refresh policies. Keep arbitrary crawling, background workers, automatic training and publication authority out of this release.
