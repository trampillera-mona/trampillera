# WEBCodePath Content Intelligence & WebCoder Training Specification

Status: architecture and implementation contract; not a claim that a live AI integration exists.

## 1. Purpose

WEBCodePath is a multidimensional learning-content system, not a folder tree. A content item may belong to several subjects, audiences, learning paths, competencies and formats at the same time. Moving an item changes an explicit relationship; it must not silently destroy other classifications.

## 2. Canonical content object

Every item should eventually use a stable record with:
- id, title, summary, body/reference, content_type
- subjects[], topics[], competencies[]
- level, audience[], role[], prerequisites[]
- learning_goals[], estimated_duration, language, translations[]
- source_url, source_creator, source_type, licence, attribution
- author, owner, reviewer, created_at, updated_at, reviewed_at
- status (draft, needs_review, verified, published, archived)
- confidence/evidence notes, version, visibility, retention policy
- learning_paths[], related_items[], duplicate_of
- accessibility metadata and content warnings where relevant

Do not infer sensitive personal traits. Learner profile fields must be learner-provided, purpose-limited and access-controlled.

## 3. Taxonomy dimensions

Use controlled vocabularies with aliases and extensible custom terms:
1. Format: course, module, lesson, micro-topic, knowledge card, checklist, quote, video, transcript, exercise, project, reference.
2. Domain/subject: software, programming, AI, data, automation, product, design, security, media, business, sciences, languages, civic and professional skills.
3. Topic and subtopic: hierarchical but multi-parent capable.
4. Difficulty: introductory, beginner, intermediate, advanced, expert.
5. Audience: open, student, educator, developer, career changer, professional; optional age bands only where necessary and lawful.
6. Competency: knowledge, skill, observable outcome and assessment rubric.
7. Learning goal: discover, understand, remember, apply, analyse, create, evaluate, teach.
8. Duration/workload: estimated minutes, sessions, course weeks.
9. Language/localisation: original language, translated languages, subtitle availability, review status.
10. Provenance: author, creator, source, rights/licence, source timestamp, transcript provenance.
11. Quality: editorial review, technical review, factual verification, accessibility, last-reviewed date, evidence.
12. Lifecycle: draft, review, verified, published, archived; visibility and ownership.
13. Relations: prerequisite, next step, alternative, related, duplicate, part-of, recommended-after.
14. Delivery: self-paced, cohort, classroom, mentor-led, project-based.
15. Context: sector, role, toolchain, region, standards and version compatibility where applicable.

## 4. Four interaction modes, one command model

All interactions must call the same validated operation service:
- Manual: forms, multi-select facets, drag-and-drop between paths, bulk selection.
- Text: natural-language instruction converted into a proposed operation.
- Voice: speech-to-text, then the exact same intent parser and confirmation flow as text.
- JARVISER WebCoder: scoped agent that reads schemas and proposes operations using the same API.

Content Operations metadata, text commands and browser-native speech recognition remain browser-local in the current interface. The video catalogue is server-backed as described in section 9; learning-path edits, cross-device learner progress, production speech and connected WebCoder operations are not yet server-backed.

## 5. WebCoder responsibilities

Train/configure WebCoder with:
- the content schema and taxonomy dictionary;
- allowed operation types and JSON schema;
- examples of ambiguous requests and clarification behaviour;
- permission model and approval thresholds;
- provenance and copyright rules for external learning resources;
- audit, rollback and conflict-handling procedures;
- test fixtures covering multilingual and voice-transcribed commands.

WebCoder must be able to:
- inspect and classify content;
- suggest missing metadata with confidence and rationale;
- identify duplicate or overlapping items;
- create a proposed learning path from approved content;
- move or link items without deleting unrelated tags;
- generate a diff/preview before bulk changes;
- report rejected/ambiguous items and why;
- learn taxonomy aliases only through reviewed changes, not by silently rewriting canonical labels.

WebCoder must not:
- publish or delete content without authorised approval;
- invent credentials, authorship, sources, licences or verification status;
- treat a YouTube URL as permission to download/copy a video;
- infer sensitive learner traits or rank learners using protected characteristics;
- change assessments, certificates or learner records without explicit authority.

## 6. Operation contract

Recommended future endpoint:
POST /api/webcodepath/organize/preview
POST /api/webcodepath/organize/execute

Preview input:
{
  "actor": {"type": "user|webcoder", "id": "…"},
  "request": {"mode": "manual|text|voice|webcoder", "text": "…"},
  "operations": [
    {
      "op": "set_metadata|move_to_path|link_relation|bulk_classify|archive",
      "target_ids": ["…"],
      "patch": {},
      "destination": "…"
    }
  ],
  "reason": "…"
}

Preview response should include:
- normalized operations and human-readable explanation;
- affected item count and before/after metadata diff;
- confidence and unresolved ambiguities;
- required permission/approval;
- warnings for rights, provenance, quality or dependency impact;
- idempotency key and expiry.

Execute accepts only a valid preview identifier plus explicit confirmation/approval. It rechecks permissions and current versions to prevent stale writes. Every change records actor, timestamp, reason, before/after values and correlation ID. Support rollback through compensating operations.

## 7. Permission tiers

- Learner: personal bookmarks, filters, personal study plan.
- Contributor: propose new content and metadata.
- Educator/editor: curate assigned courses and approve content in their scope.
- Taxonomy steward: manage controlled vocabularies and global relations.
- Administrator: manage roles, policies and platform-wide operations.
- WebCoder: service identity with explicit scoped permissions; no implicit administrator rights.

## 8. YouTube and external video workflow

Store source URL, creator/channel, title, publication metadata, available captions/transcript provenance and licence/permission notes. Use authorised APIs, creator-provided captions or user-supplied transcripts. Keep source attribution and timestamps. Do not bypass access controls, scrape restricted content, or redistribute downloaded video. Generated notes must distinguish source statements from AI interpretation and be reviewed before publication.

## 9. Acceptance criteria

- One item can have multiple subjects, competencies, paths and relations.
- Moving an item does not erase unrelated metadata.
- Manual, text, voice and WebCoder produce the same operation preview.
- Ambiguous target or destination causes a clarification, not a guessed mutation.
- Bulk operations show an exact affected-item count and diff.
- Execute revalidates permission and item version.
- All changes are auditable and reversible.
- Unverified content is never automatically promoted to verified/published.
- Browser-local prototype state is clearly distinguished from server-persisted records.

## 9. Connected video catalogue foundation

The WEBCodePath stream now reads its curated starter catalogue from `GET /api/webcodepath/videos`. The catalogue is persisted in PostgreSQL and each video reference is linked to a JARVISER source record and `jarviser_media_assets` entry.

The first catalogue contains eleven original-source embeds across programming foundations, HTML/CSS, full-stack web development, Git/GitHub, Docker, AI agents and AI-assisted coding. Video playback uses YouTube's privacy-enhanced embed player; the application does not download or rehost video files.

The `POST /api/webcodepath/videos/sync` action refreshes title, creator and thumbnail metadata through the official YouTube oEmbed endpoint. It is rate-limited and restricted to the registered, active metadata-only connectors. The connector does not retrieve captions or transcripts. Transcript ingestion and multimodal analysis remain separate authorised workflows and must not be represented as complete.

The source registry records metadata-only scope and disallows training or redistribution. Metadata sync events are recorded in `webcodepath_video_sync_events`; each video remains linked to its JARVISER media asset. If oEmbed metadata is unavailable, the catalogue preserves its curated record and reports the sync limitation rather than fabricating a result. The starter catalogue is intentionally finite; the stream loads only registered items and never repeats placeholder cards to simulate infinite supply.
