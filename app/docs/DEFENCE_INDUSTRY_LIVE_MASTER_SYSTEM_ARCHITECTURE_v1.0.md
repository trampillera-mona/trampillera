# DEFENCE INDUSTRY LIVE — Master System Architecture v1.0

**Status:** Architecture baseline / implementation guide  
**Product:** DEFENCE INDUSTRY LIVE  
**Technology provider:** TRAMPILLERA  
**Design reference:** TRAMPILLERA CLASSIC portal and its Realm Router, route-based views, Custom Display Builder, widget visibility controls, dock/media behavior, FUI window composition, and JARVISER orchestration patterns.

## 1. Product identity

DEFENCE INDUSTRY LIVE is an independent international industrial media platform. It combines:

1. A television and discussion-show operation.
2. A professional newsroom and editorial publication system.
3. A multimedia library and knowledge archive.
4. Industry, entity, event, and geographic context.
5. An audience experience for readers, listeners, viewers, and researchers.

TRAMPILLERA provides technology and infrastructure. It does not own the editorial voice or make editorial decisions.

Editorial principles:

- INFORMATION IS NOT VERIFICATION.
- UNVERIFIED DOES NOT MEAN FALSE.
- JARVISER DOES NOT REPLACE HUMAN JUDGMENT. IT STRENGTHENS IT.
- THE FINAL WORD BELONGS TO THE EDITOR.
- TECHNOLOGY ENABLES THE PLATFORM. IT DOES NOT CONTROL THE EDITORIAL VOICE.
- NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.


## Editorial independence and source-review standard

**INDEPENDENT EDITORIAL AUTHORITY. TECHNOLOGY-POWERED. HUMAN-LED.**

DEFENCE INDUSTRY LIVE (DIL) is an independent international media project. TRAMPILLERA MEDIA is its technology provider. This relationship does not confer editorial ownership, approval rights, topic-selection authority, source-selection authority, or control over DIL's conclusions to the technology provider.

### Editorial firewall
- DIL editors retain exclusive authority over commissioning, sourcing, verification, framing, publication, correction, and withdrawal.
- TRAMPILLERA MEDIA supplies infrastructure and tools. It does not approve or veto editorial content.
- JARVISER and other AI systems may assist discovery, translation, comparison, summarization, and research. They cannot independently verify a claim, authorize publication, or replace editorial judgment.
- AI-generated or AI-assisted analysis must be identified where material to the reader's understanding. A model's output is a lead for review, not a source of proof.
- No material claim is upgraded from allegation, attributed statement, or hypothesis to established fact without appropriate evidence and editorial review.

### News dossier / source review protocol
Every dossier should distinguish, using explicit labels where relevant:
1. **Original publication** — publisher, author where available, publication date, canonical URL, and supplied excerpt/media.
2. **Attributed statements** — who said what, with the exact attribution and context available.
3. **Documented facts** — claims supported by accessible primary records or independently corroborated evidence.
4. **Independent corroboration** — sources that are genuinely independent, not merely syndicated copies or rewrites of one origin.
5. **Analysis / hypothesis** — interpretation, inference, or scenario assessment, clearly labelled as such.
6. **Unknown / not established** — missing evidence, unresolved discrepancies, and facts not established by the material reviewed.

Search results, AI summaries, social posts, and syndicated duplicates are discovery leads unless separately verified. A citation count is not a corroboration count. Source review must preserve uncertainty and must not imply that absence of evidence proves falsity.

### Required reader-facing identity statement
"DEFENCE INDUSTRY LIVE is an independent international media project powered by TRAMPILLERA MEDIA technology. Editorial decisions remain exclusively with DIL."

### Non-negotiable principles
- INDEPENDENT EDITORIAL AUTHORITY. TECHNOLOGY-POWERED. HUMAN-LED.
- INFORMATION IS NOT VERIFICATION.
- UNVERIFIED DOES NOT MEAN FALSE.
- JARVISER DOES NOT REPLACE HUMAN JUDGMENT. IT STRENGTHENS IT.
- THE FINAL WORD BELONGS TO THE EDITOR.
- NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.

## 2. Reuse strategy from TRAMPILLERA CLASSIC

The implementation must reuse patterns already established in CLASSIC instead of creating a disconnected second portal.

| CLASSIC pattern | DIL adaptation |
|---|---|
| Realm Router and route-based views | Public Broadcast, Newsroom, Media Library, Industry Atlas, Editorial Desk, Operations |
| Horizontal Classic navigation | Main DIL navigation across programmes, news, media, industry desks, events and operations |
| Vertical module navigation | Persistent DIL module rail for fast movement between major workspaces |
| Custom Display Builder | User-configurable DIL workspace with module visibility and layout presets |
| Widget/block visibility controls | Show/hide Broadcast, Newsroom, Media Library, Industry Atlas, Workspaces and Editorial Desk |
| Saved display presets | Persist reader/operator display preferences without changing editorial data |
| Classic media dock/player concepts | Shared audio/video playback behavior across programmes and archive items |
| FUI window composition and wiring | Future operator workbench for connected source, media, event and analytics windows |
| JARVISER orchestration | Context-aware AI assistance with human approval boundaries |
| System diagnostics and status surfaces | Honest connector, media, API, processing and service health indicators |

Reuse must be selective. DIL keeps its own identity, editorial charter, steel/graphite visual language and information architecture. No game-specific or unrelated Classic mechanics are imported.

## 3. The three-axis interaction model

The user experience is organized along three complementary axes.

### 3.1 Horizontal — breadth and relationships

Horizontal navigation exposes the platform's full editorial and media surface:

- Live Show
- Newsroom
- Video & Audio
- Media Library
- Industry Desks
- Industry Atlas
- Events & Calendar
- Analysis
- About

Horizontal topic relationships connect one information object to other relevant objects: programme, story, company, organization, event, country, document, image, video, audio item and related coverage.

The horizontal axis answers: **What else is connected to this subject?**

### 3.2 Vertical — levels and workspaces

The vertical axis organizes the platform from public experience down to professional workspaces:

1. Public experience — reader, listener, viewer, researcher.
2. Programme and publication surfaces — shows, stories, interviews, reports and collections.
3. Editorial workspace — intake, source review, verification, editing, approval and publishing.
4. Broadcast workspace — rundown, guests, segments, media cues, stream state and archive replay.
5. Operator workspace — connectors, queues, processing, diagnostics, access and monitoring.
6. System services — orchestration, APIs, database, media storage and audit.

The vertical axis answers: **At what level of the system am I working?**

### 3.3 Depth — context, provenance and history

Every significant item can open a deep dossier or full detail view.

A dossier may contain:

- Canonical object ID and object type.
- Headline, summary and full content.
- Source URL, source organization and source type.
- Original publication time and ingestion time.
- Author, editor and language.
- Verification state and evidence references.
- Editorial state and publication history.
- Image, video, audio and document attachments.
- Usage rights and attribution.
- Related organizations, people, programmes, events, topics and other stories.
- Versions, corrections and audit events.

The depth axis answers: **What is behind this item, where did it come from, what supports it, and how has it changed?**

A source dossier must never imply verification merely because the item has been ingested or linked to related coverage.

## 4. Three primary product environments

### 4.1 Public Broadcast

The public-facing media environment includes:

- Main live-show player and broadcast status.
- Programme schedule and upcoming events.
- Main discussion show and specialist programmes.
- News and editorial cards.
- Video and audio playback.
- Photo galleries and documentary collections.
- Search, topic following, saved items and sharing.
- Transcripts, captions and language options.
- Audience questions and feedback, subject to moderation.

A stream is marked LIVE only when an actual stream source is connected and its operational state is verified. A playlist or embedded on-demand channel is not represented as a live broadcast.

### 4.2 Editorial Workspace

The editorial environment includes:

- Source intake and import queue.
- Original source preservation.
- Parsing, classification and duplicate detection.
- Claim-level verification and evidence notes.
- Contradiction and uncertainty tracking.
- Editorial drafts and versions.
- Human approval and publication controls.
- Corrections, withdrawal and archive history.
- Translation and media preparation.

### 4.3 System Operations

The operator environment includes:

- Connector health and authorization state.
- Import, media-processing and distribution queues.
- Broadcast source and player diagnostics.
- API and database health.
- Retry and failure handling.
- Role and permission administration.
- Operational logs and audit trails.
- Audience and platform analytics.

Operators maintain technical operation. Their technical role does not automatically grant editorial publication authority.

## 5. Television and discussion-show system

The television show is a core product pillar, not a decorative section of the news site.

The main programme, **DEFENCE INDUSTRY LIVE**, is a discussion-led international industry show. Its format may include a host, invited experts, interviews, roundtables, reports, documentary inserts, audience questions and source/document panels.

Proposed programme formats:

- DEFENCE INDUSTRY LIVE — flagship discussion programme.
- INDUSTRY FORUM — roundtable and expert debate.
- EXECUTIVE INTERVIEW — interviews with industry leaders.
- TECHNOLOGY REVIEW — technology and production analysis.
- INDUSTRY REPORT — field and exhibition reports.
- GLOBAL INDUSTRY — international industry developments.
- THE WEEK IN INDUSTRY — weekly editorial review.
- SPECIAL BROADCAST — special editions.

### 5.1 Show rundown

Each episode is a structured programme object with ordered segments:

- Opening
- Headline review
- Main discussion
- Industry report
- Expert panel
- Audience questions
- Final analysis
- Closing

A segment can reference guests, host, topic, source dossier, video, image, document, graphics cue, timing and archive markers. The rundown supports the live production team without constraining the host's ability to conduct a real discussion.

### 5.2 Broadcast-specific tools

- Topic Radar — topic map and unresolved research questions.
- Industry Atlas — map and entity context.
- Fact & Source Panel — source documents and verification state.
- Audience Bridge — moderated questions and feedback.
- Show Timeline — rundown, segments and media cues.
- Global Language Bridge — captions, transcript and translation.
- Broadcast Connector Layer — stream source, schedule, player health, backup slate and archive capture.

## 6. News Object Engine

A news item is a canonical information object, not merely a visual card.

Recommended object groups:

- Identity: ID, type, canonical URL, language.
- Content: headline, deck, body, summary.
- Provenance: source, author, publication time, ingestion time.
- Editorial: verification state, editorial state, owner, approvals.
- Media: images, video, audio, documents, captions, transcript.
- Context: topics, organizations, people, places, events, programmes.
- Rights: license, attribution, restrictions, expiry where applicable.
- History: versions, corrections, withdrawals, audit events.
- Metrics: views, reading completion, listens, watch time, saves and shares.

One canonical object may be rendered as a card, article, video story, audio story, programme insert, event reference or archive entry. These presentations must not create duplicate editorial identities.

## 7. Card and presentation system

Card types:

- Editorial Card
- Lead / Hero Story
- Feature Story
- Video Story
- Audio Story
- Event Card
- Document / Report Card
- Programme / Episode Card
- Organization / Entity Card
- Related Coverage Card

A card may expose only actions supported by its actual media and metadata. No false play, live, verified, source or availability states.

Where a publisher does not supply an image or video, the interface uses a clearly labelled media-unavailable fallback. It must not fabricate an image or imply that a placeholder depicts the reported event.

## 8. Human Decisions and System Operations

These are separate authority domains.

### Human Decisions

- Editorial policy and coverage priorities.
- Topic selection and programme commissioning.
- Guest selection and interview decisions.
- Claim assessment and verification acceptance.
- Editorial framing and corrections.
- Approval, publication and withdrawal.
- Live editorial direction and final statements.

### System Operations

- Fetching, parsing and normalizing source material.
- Deduplication suggestions.
- Media transcoding and metadata extraction.
- Queue scheduling and retries.
- Translation and transcript generation.
- Search, indexing and relationship suggestions.
- Player, connector and API monitoring.
- Metrics, archiving and audit recording.

The system may prepare options and evidence. It cannot silently convert an operational event into an editorial decision.

## 9. JARVISER and Orchestrator

### JARVISER — AI Assistant

JARVISER can classify material, summarize documents, extract claims, compare sources, identify uncertainty, prepare host briefs, draft translations, generate transcript drafts and suggest related coverage.

AI output is labelled as AI-assisted where appropriate. It is not a source, proof or editorial approval by itself.

### Newsroom Orchestrator — Process Coordinator

The Orchestrator coordinates jobs between connectors, parsers, media processors, JARVISER, databases, queues and user workspaces. It records task state, retries recoverable failures, routes exceptions and notifies the responsible human role.

It does not approve, publish, select guests or make editorial judgments.

### Live Assistant

During a broadcast, the Live Assistant may retrieve approved background dossiers, source documents, previous coverage and prepared facts for the host and production operator. It must not inject unverified claims into the live programme or speak on behalf of the host.

## 10. Connector & Integration Layer

Connector families:

- Sources — RSS, official releases, publisher sites and authorized feeds.
- Media — video, audio, photography and media storage.
- Documents — PDF, office documents, reports and presentations.
- Entities — companies, institutions, people and organizations.
- Events — exhibitions, conferences, programmes and broadcasts.
- Geography — countries, regions, cities, facilities and map references.
- Broadcast — live stream, playlist, player, recording and archive systems.
- Translation — language, subtitles, captions and transcripts.
- Audience — feedback, moderated questions and engagement metrics.
- Analytics — operational and audience measurement.

Connector states must be explicit: CONNECTED, AVAILABLE, DEGRADED, DISCONNECTED, ERROR or REQUIRES AUTHORIZATION. A connector is not reported as connected without a successful health or capability check.

## 11. Data & Audit Layer

Core services:

- Database — canonical records, relations, permissions and workflow state.
- Media Storage — source and processed images, video, audio, captions and documents.
- Logs — operational events, connector runs, errors and orchestration traces.
- Versions — content revisions, corrections and rollback history.
- Permissions — roles, scopes, session and access policy.
- Provenance — source attribution, acquisition metadata and evidence references.
- Rights Registry — media licensing, usage restrictions and required credits.
- Editorial Audit — who changed, reviewed, approved, published or withdrew an item, and when.

Privacy-minimized audience measurement must avoid storing raw IP addresses as visitor identity. Retention, consent and access policies must be documented before production analytics are enabled.

## 12. Core state model

Do not compress independent state domains into one status field.

| Domain | Example states |
|---|---|
| Intake | RECEIVED / REJECTED |
| Verification | UNVERIFIED / IN_REVIEW / VERIFIED / DISPUTED |
| Editorial | DRAFT / APPROVED / PUBLISHED / WITHDRAWN |
| Media | PENDING / PROCESSING / READY / FAILED |
| Distribution | QUEUED / SENT / ERROR |
| Broadcast | SCHEDULED / STANDBY / LIVE / ENDED / FAILED |
| Archive | ACTIVE / ARCHIVED |

Publication requires the configured human approval gate. Verification and editorial approval remain distinct.

## 13. Audience interaction

Audience roles include reader, listener, viewer and researcher.

Supported interaction patterns:

- Read, watch and listen.
- Open transcript and captions.
- Save and follow topics or organizations.
- Share canonical links.
- Ask a question or submit a correction.
- Submit a programme topic suggestion.
- Participate in moderated polls or audience questions.
- Report accessibility or media playback issues.

Audience engagement is not evidence of factual accuracy. Moderation and privacy controls apply to all audience-submitted material.

## 14. Implementation sequence

1. Inventory and protect the existing TRAMPILLERA CLASSIC patterns.
2. Reuse the horizontal navigation, vertical module rail, route/view model and Custom Display Builder concepts.
3. Implement DIL three-axis public navigation and deep dossiers.
4. Finalize News Object and card contracts.
5. Build the Broadcast / Show workspace and rundown model.
6. Build Editorial Workspace and verification gates.
7. Build Operations Desk and connector health.
8. Integrate JARVISER and the Orchestrator under explicit permission boundaries.
9. Connect the separate DIL API and database.
10. Verify staging, mobile behavior, media states, permissions and audit trails before any production release.

## 15. Non-regression and release rules

- TRAMPILLERA CLASSIC remains unchanged by DIL adaptations.
- DIL remains an independent editorial product.
- The DIL static site, editorial API and database are isolated from unrelated production services.
- No production database or service is repurposed.
- Automatic deployment remains disabled where the owner requested manual release control.
- No placeholder stream, sample metric, mock status or AI-generated claim is represented as a verified live result.
- Each release has a known commit, test result, deployment record and rollback point.
