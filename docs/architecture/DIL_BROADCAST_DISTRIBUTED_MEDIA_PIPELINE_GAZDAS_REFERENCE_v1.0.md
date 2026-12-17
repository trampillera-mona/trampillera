# DIL Broadcast — Distributed Media Pipeline Reference (GaZDaS) v1.0

**Document ID:** DIL-BCAST-GAZDAS-001  
**Status:** PRESERVED REFERENCE / PROPOSED ARCHITECTURE  
**Date:** 2026-12-09  
**Parent:** TRAMPILLERA ECOSYSTEM  
**Product domain:** DEFENCE INDUSTRY LIVE MEDIA NETWORK  
**Source:** User-provided GaZDaS architecture text in this project conversation. This document normalizes and preserves its technical content; it is not an independent certification or a claim of implementation.

## 1. Purpose and relationship to TRAMPILLERA

This document records the distributed media-platform architecture contributed under the name **GaZDaS**. It is a detailed technical reference for DIL TV & Radio LIVE and a candidate source of reusable capabilities for other TRAMPILLERA products.

It does not create a separate ecosystem or authorize indiscriminate reuse. Every receiving product must assess functional fit, data ownership, rights, privacy, security, operational cost, performance, and rollback requirements.

**Architecture rule:** separate the control plane (catalogues, schedules, permissions, orchestration and state) from the media data plane (audio/video transport, processing, storage and delivery).

## 2. Functional planes

| Plane | Responsibility | Typical components |
|---|---|---|
| Capture and contribution | Capture signals and deliver them from a venue or remote contributor | Cameras, microphones, mixers, encoders, gateways, mobile contribution |
| Transport | Carry media between venue, ingest and processing | SRT, RTMP/RTMPS, RIST, WebRTC, managed IP |
| Processing | Validate, normalize, encode, package and record | Ingest, validators, normalizer, transcoder, packager, recorder |
| Control and orchestration | Manage events, sessions, sources, schedules, roles and routing | API, scheduler, task queue, resource catalogue, state machine |
| Storage and media library | Preserve masters, derivatives and metadata | Object storage, metadata database, archive |
| Distribution | Deliver live and on-demand media | Origin, CDN/edge cache, HLS/DASH player |
| Observability | Measure quality and operational state | Metrics, logs, traces, alerts, incident journal |
| Security and rights | Protect infrastructure, access and licensed content | IAM, scoped tokens, TLS, encryption, optional DRM, audit |

## 3. Venue capture and contribution

A venue may range from a single camera, microphone and software encoder to a multi-camera production with audio mixing, graphics, interpreters, return communication and redundant connectivity.

Capture inventory may include fixed, PTZ and mobile cameras; presentation/computer feeds; microphones, audio consoles and separate language/interpretation tracks; video switchers, signal matrices and routing equipment; hardware or software encoders; local recording, backup encoder, independent network path and UPS.

Distinguish the high-quality production signal from the compressed contribution signal sent over a network. Preserve a local master where practical, especially when the network or central processing path is unreliable.

A source record should identify source ID, event/session/venue, source role or camera angle, protocol, codec, dimensions, frame rate, audio tracks, authorization scope, technical state, health, timestamps and destination. Example identifiers are illustrative, not live endpoints.

## 4. Contribution transport choices

| Protocol | Appropriate role | Important qualification |
|---|---|---|
| SRT | Reliable contribution over variable public networks | UDP-based transport with recovery and configurable latency; configure encryption and keys securely |
| RTMPS | Broadly compatible encoder-to-ingest contribution | TLS-protected RTMP; useful for compatibility, not the preferred mass viewer-delivery protocol |
| WebRTC | Interactive low-latency communication and return feeds | Suitable for interactive contribution or small groups; not automatically the main one-to-many broadcast path |
| RIST | Professional IP contribution alternative | Consider when equipment and partner workflows require it |
| SMPTE ST 2110 | Managed professional studio IP core | Advanced facility design requiring suitable network, timing/synchronization and specialist engineering; not an MVP prerequisite |

SRT parameters such as latency, bandwidth limits and caller/listener/rendezvous mode must be selected per network and encoder. Secrets/passphrases must never be placed in source control, public URLs, browser code or logs. Use separate credentials per source/event and rotate them under a documented procedure.

ST 2110 is a later-stage option for a properly resourced production facility, not a default requirement for remote contributors or the initial web broadcast service.

## 5. Ingest, validation and recording

Ingest is a managed service, not merely a public stream URL. It should authenticate the source; authorize the source for the event/session and destination; validate codec, dimensions, frame rate, audio tracks and timestamps; measure incoming bitrate, packet loss, jitter, latency and interruptions where supported; register the source and its current technical state; create a durable processing/recording task; and retain an original or contribution recording before downstream transformations where feasible.

Technical signal health and editorial verification are separate state domains. **SIGNAL_HEALTHY** must never imply **EDITORIALLY_VERIFIED** or **PUBLISHABLE**.

## 6. Normalization and media processing

Normalize heterogeneous inputs to documented internal profiles: container and codec profile; audio channel layout and language-track metadata; timecode/timestamp conventions; event/session/source association; synchronization checks and audio/video drift detection; colour and frame-rate handling where required.

The transcoder may generate multiple renditions. Illustrative profiles from the source reference (not fixed requirements):

| Profile | Dimensions | Indicative bitrate | Use |
|---|---:|---:|---|
| 4K | 3840×2160 | 12–25 Mbit/s | High-quality archive or premium playback |
| 1080p | 1920×1080 | 4–8 Mbit/s | Main delivery |
| 720p | 1280×720 | 2–4 Mbit/s | General delivery |
| 480p | 854×480 | 0.8–1.5 Mbit/s | Constrained networks |
| 360p | 640×360 | 0.4–0.8 Mbit/s | Low-bandwidth mobile |
| Audio-only | — | 64–128 kbit/s | Radio/audio mode |

These are starting ranges only. Actual ladders must be measured against content complexity, device support, encoder efficiency, bandwidth, storage and cost.

Codec candidates: H.264/AVC for broad compatibility; H.265/HEVC where device support and licensing are acceptable; AV1 where encoding/decoding support and cost justify it; AAC for broad audio compatibility; Opus for WebRTC and suitable low-latency audio use.

## 7. Packaging and adaptive delivery

The packaging stage produces manifests and media segments for HTTP delivery: HLS as the initial broadly compatible delivery format; MPEG-DASH and CMAF as later compatibility/efficiency options when justified; LL-HLS or LL-DASH only where measured latency requirements justify added complexity; subtitle, caption, original-audio and interpretation tracks as separate selectable assets where supported.

Adaptive Bitrate (ABR) playback selects among available renditions based on measured network and buffer conditions. The player must expose truthful quality and playback state, and handle rendition fallback without claiming uninterrupted service when errors occur.

Typical path:

**Contribution → Ingest → Validation/Recording → Normalize → Transcode → Package → Origin → CDN/Edge → Player**

## 8. Multi-camera and multi-session model

A session can contain multiple synchronized camera sources and audio tracks. Supported production modes may include:

1. **Director-switched output:** an operator selects the programme output; AI assistance may suggest technical cuts but must not assume editorial authority.
2. **Viewer-selectable angles:** viewers choose among authorized synchronized feeds.
3. **Multiview:** multiple feeds are displayed together for a legitimate production or viewing purpose.

The system must record synchronization assumptions, source roles, active programme output, switching events and known gaps. Viewer-selectable feeds require explicit rights and access checks for every source. Multiview must not expose restricted feeds to unauthorized viewers.

## 9. Event, venue and resource catalogue

Recommended domain entities: organization; venue and room/hall; event; event day; session; camera/source; audio channel/interpretation track; operator and contributor; broadcast/stream; recording and media asset; playlist/programme; user, role, scope and permission.

Relationships should allow one event to contain multiple days, venues, halls, sessions, sources, language tracks, live outputs and recordings.

## 10. Scheduling and lifecycle orchestration

The scheduler should create and prepare broadcasts in advance; reserve encoder, ingest and processing capacity; detect conflicts involving rooms, sources, operators and time windows; notify responsible operators; start preparation and ingest through authorized actions; monitor readiness and source health; create post-event processing tasks; and register recordings and derivatives in the media library.

Suggested lifecycle:

**DRAFT → SCHEDULED → PREPARING → LIVE → PAUSED → ENDED → PROCESSING → PUBLISHED → ARCHIVED**

This is a proposed state model, not a statement that these transitions currently exist in production. Each transition requires an authorized actor or defined automation policy, preconditions, timestamp, outcome, error path and audit record. LIVE must be based on verified active signal evidence, not a schedule or UI toggle.

## 11. Media masters, derivatives and archive

Keep separate: original/master recording; production/programme output; web/mobile renditions; audio-only extraction; clips and excerpts; subtitle/transcript/translation files; temporary or rejected working materials; metadata and rights records.

Use hot, warm and cold storage tiers only when actual volume and retrieval requirements justify them. Keep independent backups and test restoration. Git should contain code, schemas, documentation and small manifests—not large video masters.

Each media asset should have a stable Asset ID and relevant metadata: title, description, event/session/source IDs; creator, contributor and acquisition source; capture/ingest/processing timestamps; duration, dimensions, frame rate, codec and audio tracks; languages, captions and transcript references; rights holder, license, attribution, permitted uses, territories and expiry; original/derivative relationships and transformation history; checksum and verification method; publication, retention and archive state; correction and access history.

A checksum establishes byte integrity only. It does not by itself prove truth, authorship, permission or authenticity.

## 12. Origin, CDN and player delivery

Origin stores or serves packaged manifests and segments. A CDN caches and distributes eligible content through edge locations to reduce origin load and improve delivery geography. CDN use is a scale and cost decision, not a prerequisite for a small controlled test.

The player should support, where available: adaptive quality; language/audio-track selection; captions/subtitles; camera selection when authorized; playback error reporting; truthful LIVE / RECORDED / PREMIERE / REPLAY labels; accessible controls and mobile-friendly operation.

## 13. Roles and authorization

Candidate roles: platform administrator; event organizer; director/producer; venue operator; contributor; interpreter; moderator; editor; rights reviewer; analyst; viewer.

Authorization is contextual: subject → role → scope → action. A venue operator should only control assigned sources; an editor may edit metadata without deleting masters; a translator may access an assigned audio track without automatically receiving unrelated raw footage. Enforce authorization server-side; UI hiding is not access control.

## 14. Security, rights and privacy

Use TLS for management APIs and web interfaces; encrypted contribution transport where supported and correctly configured; short-lived, scoped access tokens for private playback and contribution; separate credentials per source/event with rotation and revocation; signed CDN URLs, domain restrictions, rate limits and geographic rules only where lawful and needed; DRM only when licensing/business requirements justify its cost and support burden. Watermarking is not a substitute for access control or rights management.

Require explicit consent and legal basis for recording, publication and retention. Rights to record, edit, publish, redistribute, subtitle, translate and archive must be considered separately. Do not record private communications or restricted feeds without authorization. Keep secrets and unnecessary personal data out of logs.

## 15. Reliability and failure handling

Potential resilience measures: local recording at venue; backup encoder; independent network connection; redundant ingest/processing where justified; replicated origin/storage and tested backups; CDN or regional failover when audience and availability needs justify it; controlled restart and recovery procedures.

Classify incidents distinctly: source/camera lost; contribution network lost; bitrate or quality degraded; ingest failure; processing/transcoding failure; packaging/origin failure; CDN/delivery failure; player/device failure; archive or metadata failure.

Each incident needs timestamp, affected IDs, observable evidence, responsible role, action, recovery result and unresolved impact. Do not report recovery until a verification check succeeds.

## 16. Observability and audience analytics

| Area | Example metrics |
|---|---|
| Capture/encoder | frame rate, bitrate, encoder errors, temperature when exposed |
| Network | packet loss, RTT, jitter, throughput |
| Ingest | connection state, incoming bitrate, interruptions, protocol errors |
| Transcoder | queue depth, processing latency, resource use, failures |
| Origin | request volume, latency, 4xx/5xx, cache behavior |
| CDN | hit ratio, regional delivery latency, errors, egress |
| Player | start success, rebuffering, selected quality, playback errors |
| Audience | aggregate viewers, sessions, completion/retention where consent and privacy rules allow |

Use metrics, structured logs and traces as separate observability signals. Avoid collecting precise location or personal viewing histories unless there is a documented, lawful, proportionate need and appropriate consent/controls.

## 17. AI-assisted media operations

AI may assist with speech-to-text and subtitle drafts; transcript search; chapter and highlight suggestions; speaker-label suggestions; technical detection of silence, black frames and audio/video drift; thumbnail and metadata drafts; moderation assistance; workload estimation.

AI outputs remain proposals until checked where accuracy, identity, quotations, translation, rights or editorial context matter. AI must not independently publish, certify provenance, grant access, make editorial decisions or label an unverified stream as live.

## 18. Deployment topologies

| Model | Description | Appropriate use |
|---|---|---|
| Cloud | Central hosted processing and delivery | Rapid start where bandwidth and service limits permit |
| Hybrid | Local capture/recording plus hosted control/processing/delivery | Practical resilience for distributed venues |
| On-premises | Controlled local facility | Specific data, latency or facility requirements |
| Edge-first | Processing near the source | Constrained uplinks or local workflows |
| Multi-region | Multiple regional processing/delivery zones | Proven international scale and recovery needs |

For an initial DIL implementation, prefer a modest hybrid path: local OBS/FFmpeg recording and contribution, a small managed ingest/processing capability when funded, and HLS delivery. Do not overload the existing TRAMPILLERA web service with high-volume video transcoding or master-file storage. Keep deployment compatible with the existing Git + Render approach for the web/control application; any separate media infrastructure requires a justified resource and cost review.

## 19. Phased implementation

**MVP:** event/session/source catalogue and stable IDs; one authenticated contribution path (SRT or RTMPS selected for the actual encoder/network); one real video output and one audio path; recording and asset metadata; HLS playback with basic quality/error monitoring; rights and editorial release gates; archive retrieval and audit history.

**Next:** rendition ladder and worker queue; transcripts and subtitle drafts; language tracks; multi-camera director output; source health dashboard and incident procedures.

**Later:** viewer-selectable synchronized angles; WebRTC interactive contribution; RIST where partner equipment requires it; DASH/CMAF and low-latency modes where justified; CDN redundancy, multi-region recovery and advanced analytics; ST 2110 only for a suitably funded professional facility.

One reliable, honestly labelled video stream and one audio stream are preferable to many simulated channels.

## 20. TRAMPILLERA reuse assessment

Potential reusable capabilities: media asset metadata and derivative lineage; rights/provenance registry; asynchronous media processing workers; transcription/subtitle pipeline; adaptive web video player; event and schedule model; technical health monitoring; archive and retention policies.

Potential receiving domains include AQUARELLE STUDIO (video/film workflows), WEBCodePath (learning media), LUXIMMO (property video and virtual tours), and other media-heavy products. These are candidates, not approved integrations. Reuse requires a product-specific adapter and assessment; DIL editorial rules must not be imposed on unrelated products, and unrelated product data must not be exposed to DIL.

## 21. Safety and scope boundaries

DIL is an independent journalism, research and media platform. Visualizations and reporting concerning industrial or defence-related subjects must use lawful public information or materials provided with appropriate permission. This media architecture is not a system for operational military command, target selection, vulnerability discovery, surveillance of restricted facilities or combat optimization. Camera, drone and sensor inputs are subject to applicable law, consent, rights and safety review.

## 22. Source references

The following references were included in the user-provided GaZDaS text. They are retained as reading references, not as proof that this architecture has been implemented or that every interpretation has been independently validated:

1. SMPTE ST 2110 — https://www.smpte.org/standards/st2110
2. Fastly — What is a Video CDN — https://quic.fastly.com/learning/what-is-a-video-cdn
3. IETF Datatracker — draft-sharabayko-srt-00 — https://datatracker.ietf.org/doc/draft-sharabayko-srt/00/
4. SMPTE ST 2110-10:2022 — https://pub.smpte.org/latest/st2110-10/st2110-10-2022.pdf
5. SMPTE ST 2110 Standard Overview — https://www.smpte.org/st2110-standard-overview
6. SMPTE ST 2110 FAQ — https://www.smpte.org/smpte-st-2110-faq
7. SMPTE ST 2110-20:2022 — https://pub.smpte.org/doc/st2110-20/20221214-pub/st2110-20-2022.pdf
8. SMPTE OV 2110-0:2018 — https://pub.smpte.org/latest/ov2110-0/ov2110-0-2018.pdf
9. Nevion — What is SMPTE ST 2110? — https://nevion.com/lexicon/what-is-smpte-st-2110/
10. PacketStorm — SMPTE 2110 & ST 2110 Standards — https://packetstorm.com/smpte-2110/
11. Wikipedia — SMPTE 2110 — https://en.wikipedia.org/wiki/SMPTE_2110
12. Matrox Video — What is SMPTE ST 2110? — https://video.matrox.com/en/resources/guides-articles/what-is-smpte-st-2110/
13. SMPTE ST 2022-8:2019 — https://pub.smpte.org/pub/st2022-8/st2022-8-2019.pdf
14. AWS Elemental — Uncompressed Media Over IP on AWS — https://d1.awsstatic.com/AWS_Elemental_docs/AWS_Elemental_White_Paper_Uncompressed_Media_Over_IP_on_AWS.pdf
15. Educative — OTT System Design Explained — https://www.educative.io/blog/ott-system-design

Before production decisions, verify current standards editions, protocol implementations, licensing implications, provider capabilities and operating costs against authoritative current documentation.

## 23. Verification boundary

This document is a preserved architecture reference derived from user-supplied material. It does not establish that DIL currently has a production ingest endpoint; live SRT/RTMPS/RIST/WebRTC contribution; a transcoding or packaging service; HLS/DASH origin or CDN; synchronized multi-camera switching; a production media asset registry; a rights-management workflow; a production broadcast scheduler; multi-region redundancy or tested disaster recovery; or a functioning JARVISER-to-media orchestration integration.

Each capability must be implemented and independently tested before its status can be raised from PROPOSED to EXECUTED or VERIFIED.

**Governing rule:** preserve the source architecture, implement only what is justified, and never report a proposed media capability as a working service.
