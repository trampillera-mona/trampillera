# TRAMPILLERA OPEN COMPUTE EXCHANGE (TOCE)
## Architecture proposal and availability assessment

**Status:** RESEARCH / DESIGN ONLY — no provider connected, no compute job submitted, no spending enabled.
**Parent product:** AQUARELLE STUDIO — LOUIS
**Orchestration:** JARVISER
**Research and evaluation:** RIMA
**Resource abstraction and execution policy:** OLAMAQ

## 1. Mission

TOCE discovers, qualifies, schedules and verifies compute capacity that is legally and explicitly available to the project. It prefers:
1. Donated / volunteer capacity with explicit opt-in and compatible terms.
2. Genuinely free public quotas and research allocations.
3. Reciprocal community pools / compute-credit exchanges.
4. Low-cost on-demand GPU.
5. Reserved or always-on infrastructure only when separately approved.

“Idle” does not mean “available”. TOCE must never probe, commandeer, exploit, or run workloads on machines without explicit authorization. It must not bypass provider quotas, account limits, access controls, or terms.

## 2. Workload classes

- **Interactive creative generation:** image/video generation where a human is waiting. Requires predictable queue, compatible model/runtime, sufficient VRAM, and result delivery.
- **Batch / elastic generation:** multiple independent images, clips, upscales, renders, transcodes or evaluation jobs. Best fit for spot / serverless GPU and volunteer capacity.
- **Research and evaluation:** model benchmarking, public-data analysis, prompt/model comparison. Can use volunteer/research allocations when terms permit.
- **Local orchestration:** job preparation, prompt/script/storyboard authoring, validation, metadata, queueing and result cataloguing. Runs on the user's thin client only where practical, otherwise on a small coordinator.

Do not split one video diffusion inference across unrelated volunteer GPUs unless the model/runtime explicitly supports distributed inference. Prefer splitting a project into independent shots, frames, variants, upscales or evaluation units.

## 3. Candidate landscape — initial evidence review

| Candidate | What is documented | Suitability | Current decision |
|---|---|---|---|
| BOINC Central | Free volunteer high-throughput compute for scientific/non-profit work; open-source software; public non-sensitive input/output; independent batch jobs. | Research and public-good batch work, not private commercial film generation. | Research adapter only; not a general free GPU pool. |
| AIs@home | Volunteer NVIDIA GPU network; invitation-only alpha; documented 16 GB+ NVIDIA GPU and 64-bit Linux requirements; current workloads are scientific proof tasks. | Experimental AI research, not a general image/video API. | Watchlist / possible research collaboration. |
| AI Commons | Open-source volunteer AI inference MVP; author reports end-to-end tests on a small local setup; no public coordinator yet; early and protocol may change. | Potential future adapter after independent audit and public network availability. | Prototype only; do not send secrets or paid API credentials. |
| Osiris Compute | Browser-based private compute circles, currently described as private beta; devices in a trusted circle, browser WebAssembly/WebGPU/WebRTC. | Small trusted-circle experiments and parallel browser-safe workloads; not evidence of a global public GPU marketplace. | Watchlist / controlled proof of concept. |
| Depined / Arclode / similar networks | Public claims of idle-device AI/render compute marketplaces. | Potential community capacity, but availability, performance, payout/credit rules, security and commercial terms require independent verification. | Discovery leads only; no production trust until audited. |
| RunPod / fal.ai and comparable on-demand providers | Commercial serverless or rented GPU capacity. | Practical fallback for image/video production with API/job lifecycle. | Paid fallback, disabled until per-job approval and budget cap. |

## 4. TOCE architecture

### 4.1 Resource Registry
Store provider and node capabilities:
- provider / network identity and legal terms version;
- capability tags: image, video, audio, 3D, CPU batch, inference;
- GPU vendor/model, VRAM, RAM, runtime, supported model versions;
- region, availability window, cold-start estimate, queue estimate;
- pricing mode: donated, quota, credits, per-second, per-minute;
- data policy, retention, logging, confidentiality classification;
- last verified timestamp and evidence link.

Never treat provider marketing counters as verified live capacity. Separate CLAIMED, OBSERVED, BENCHMARKED, and VERIFIED fields.

### 4.2 Capability matching and scheduler
Input: a signed job manifest containing task class, model/runtime, resource floor, deadline, output format, data classification, maximum cost and allowed provider classes.

Reject a candidate if it fails any hard constraint. Rank remaining candidates by:
1. permission and terms fit;
2. data/privacy fit;
3. model/runtime compatibility;
4. verified quality and reliability;
5. expected total cost;
6. queue + cold-start + execution time;
7. geographic / transfer latency.

Free is not automatically best: a slow or unreliable free queue must not block a time-sensitive job.

### 4.3 Worker contract
Every worker must opt in and advertise capabilities. Each task receives:
- unique job ID and idempotency key;
- signed, time-limited lease;
- least-privilege input bundle;
- explicit resource/time ceiling;
- output schema and checksum requirement;
- cancellation and timeout instructions.

Workers must not receive TRAMPILLERA credentials, user browser cookies, unrelated project files, or private prompts unless a separately approved trusted-provider path explicitly allows it.

### 4.4 Verification
- verify output existence, format, dimensions, duration, codec and checksum;
- retain provider/job/model/version/seed/settings provenance where available;
- compare expected artifacts against manifest;
- retry or route to a second provider for critical results;
- mark outputs UNVERIFIED until checks pass;
- human review remains the final approval for creative quality and publication.

### 4.5 Cost and safety controls
- default spend cap = 0;
- paid execution requires human approval for that job or a previously approved explicit budget;
- per-job and per-day hard limits;
- no auto top-ups, no persistent GPU instance by default;
- stop/release worker after result or timeout;
- redact secrets and private metadata from job payloads;
- no confidential, personal, or rights-restricted assets on untrusted volunteer nodes;
- audit log for routing, consent, costs, retries and result verification.

## 5. Integration responsibilities

- **LOUIS:** creative intent, script, shot list, prompt variants and acceptance criteria.
- **RIMA:** provider discovery, model comparison, benchmark analysis, quality scoring and evidence review.
- **JARVISER:** job contract validation, approval gate, dispatch, retries, status tracking and audit trail.
- **OLAMAQ:** resource registry abstraction, local node/worker lifecycle, compute telemetry and execution adapters.
- **AQUARELLE:** project UI, job queue, generated asset intake, provenance and human creative review.

Existing JARVISER text routes are not a production GPU scheduler. TOCE must be implemented as a separate module/adapter and connected only after its contract and tests are ready.

## 6. Delivery roadmap

### Phase 0 — evidence and policy
- maintain a provider evidence register;
- verify terms, public availability, supported models and actual limits;
- classify candidates as RESEARCH, SANDBOX_TEST, APPROVED, or REJECTED.

### Phase 1 — provider-neutral job contract
- define JSON job manifest and result manifest;
- implement dry-run scheduler and deterministic provider scoring;
- add budget=0 default and approval state;
- add mocked provider tests. Mock results must be visibly marked SIMULATED.

### Phase 2 — first real low-risk proof
- use one public, non-sensitive image prompt;
- choose one provider with clear terms and a genuinely free allowance or explicit test grant;
- require user approval before submission;
- measure queue, cold start, execution, output integrity and actual cost;
- do not claim success until the returned artifact is fetched and validated.

### Phase 3 — real adapters
- first integrate a serverless image provider;
- then an on-demand video provider;
- then evaluate opt-in volunteer networks and trusted compute circles;
- keep provider adapters replaceable.

### Phase 4 — federated exchange
- contributor enrollment and explicit consent;
- hardware attestation / benchmark and reputation;
- signed leases, sandboxed execution and result verification;
- optional compute credits based on verified work, not speculative tokens;
- reciprocal contribution accounting only after legal and abuse review.

## 7. First acceptance test

A single public, non-sensitive image-generation task:
1. human approves provider and maximum cost (or confirms $0 quota);
2. JARVISER validates manifest;
3. RIMA records model/provider evidence;
4. OLAMAQ selects a compatible worker;
5. provider returns a real artifact and job metadata;
6. TOCE validates file type, size, checksum and provenance;
7. AQUARELLE receives the asset;
8. ledger records actual charge as zero or the exact provider-reported amount.

Pass criteria: real artifact retrieved; no unapproved spend; no secret in payload; status is VERIFIED only after checks; provider and model are recorded.

## 8. References reviewed (7 December 2026)

- BOINC Central scientist access and eligibility: https://boinc.berkeley.edu/central/scientist.php
- AIs@home project and requirements: https://boinc.aisathome.org/aisathome/
- AI Commons project status and limitations: https://github.com/tartalonllc/ai-commons
- Osiris Compute private-circle / private-beta description: https://osirisindustries.net/compute/
- Depined public network claims: https://www.depined.org/
- Arclode public network claims: https://arclode.com/
- RunPod pricing and docs: https://www.runpod.io/pricing and https://docs.runpod.io/
- fal.ai inference catalogue and serverless docs: https://fal.ai/inference and https://fal.ai/docs/documentation/serverless

This document is an architecture and evidence snapshot, not a statement that any candidate is connected, free for commercial use, secure for confidential data, or currently accepting our jobs.


## 9. Global discovery and regional coverage

TOCE is global by design. The registry must not assume that North America and Western Europe are the whole market. Discovery is organized by operational region and then by country / metro / provider zone:

- North America: US, Canada, Mexico, Central America and Caribbean.
- Latin America: Brazil, Argentina, Chile, Colombia, Peru and other markets.
- Europe: EU/EEA, UK, Balkans, Eastern Europe, Caucasus and Türkiye.
- Middle East: Gulf states, Israel, Jordan and neighbouring markets.
- Africa: North, West, Central, East and Southern Africa.
- South Asia: India, Pakistan, Bangladesh, Sri Lanka and neighbouring markets.
- East Asia: China, Japan, South Korea, Taiwan and Hong Kong, subject to legal and provider restrictions.
- Southeast Asia: Singapore, Malaysia, Indonesia, Thailand, Vietnam, Philippines and neighbouring markets.
- Oceania: Australia, New Zealand and Pacific Islands.

Each provider may serve multiple regions, but actual GPU location must be recorded per offer or deployment. A provider's global sales footprint is not proof that a particular GPU is physically available in every region.

### Initial global discovery leads (not endorsements)

| Region / reach | Candidate | Resource type | Evidence / qualification |
|---|---|---|---|
| Global, 190+ countries claimed | Salad Community Cloud | Consumer GPUs, container workloads | Provider describes a global community pool and interruption-tolerant workloads. Treat inventory and price as live-offer data, not guaranteed capacity. |
| Global / multi-region | OpenGPU Network | GPU marketplace / routing | Public site claims 40+ locations and GPU routing. Claims require live dashboard/API verification and independent benchmarking. |
| Worldwide marketplace | Nosana | Distributed GPU compute | Provider advertises worldwide on-demand GPU for inference, rendering and simulation. Check live offers and terms. |
| Global marketplace | Akash Network | Decentralized CPU/GPU deployments | Provider marketplace with provider bidding; verify GPU availability and region for each deployment. |
| Multi-region | RunPod | Pods, serverless GPU and clusters | Region/stock varies by product and time; check actual endpoint/offer before routing. |
| Multi-region | Vast.ai | Third-party GPU marketplace | Offers are host-dependent and preemption/reliability vary; use only with retries and data controls. |
| Global / multi-region | Shadeform | GPU provider aggregator | Candidate for multi-provider discovery and provisioning; verify provider coverage and API terms. |
| Multi-region / emerging markets | Zenlayer | Edge and cloud infrastructure | Candidate for regional edge reach; GPU capability and exact country must be verified per service. |
| Europe / eligible research institutions | EuroHPC JU | National supercomputing access | Free access calls exist for eligible organisations and approved open-science / industrial research; not walk-up commercial creative compute. |
| Global volunteer science | BOINC / BOINC Central and VCOMP directory | Volunteer CPU/GPU research | Useful for eligible open research and independent batch tasks, not general commercial image/video generation. |
| Browser / private circles | Osiris Compute | WebAssembly / WebGPU / WebRTC peer compute | Private trusted circles; not a public global pool. |
| Browser / research prototype | Distributive DCP | Browser workers and compute credits | Browser worker documentation exists; test current public network availability, supported workloads and terms before treating as capacity. |
| Distributed AI research | AI Commons, AIs@home | Volunteer / experimental AI compute | Early or restricted programmes; watchlist, not production capacity. |

The regional inventory is a discovery map, not a guarantee of live capacity. Every candidate is rechecked before a job is dispatched.

## 10. Mandatory filters, aggregators, distributors and balancers

TOCE is composed of independent services/adapters. These are not optional UI filters; they are part of the control plane.

### 10.1 Aggregator layer — PROVIDER AGGREGATORS
- Pull offers from provider APIs, public marketplaces, research calls, volunteer directories and approved community coordinators.
- Normalize all offers into one canonical schema.
- Deduplicate the same physical host or resold capacity where detectable.
- Preserve source, timestamp, raw offer ID and terms version.
- Refresh on a schedule appropriate to source volatility; do not label stale inventory as available.
- Support pull APIs, webhooks, provider agents and manual verified submissions.

### 10.2 Hard filters — ELIGIBILITY GATE
Reject before scoring if any condition fails:
- no explicit permission / no valid opt-in / unacceptable terms;
- unsupported country, sanctions, export-control or residency restriction;
- model/runtime or GPU/VRAM incompatibility;
- insufficient RAM, storage, network or execution time;
- privacy / confidentiality / intellectual-property mismatch;
- no verifiable identity or unacceptable worker isolation;
- missing price, unclear billing, no spend ceiling, or no cancellation path;
- no result retrieval mechanism or unacceptable output retention;
- provider health, stale heartbeat or failed benchmark below threshold.

### 10.3 Soft filters and scoring — QUALITY GATE
Score eligible offers on:
- region and network latency;
- actual GPU model, VRAM and measured throughput;
- model/runtime readiness and cold-start time;
- historical success, failure, preemption and retry rate;
- queue depth and expected wait;
- total cost including storage, egress, startup, minimum billing and taxes where applicable;
- data residency, privacy controls and isolation level;
- energy/carbon data only where measured and attributable;
- provider diversity to avoid correlated failures.

Do not let a cheap headline GPU-hour hide egress, minimum runtime, storage or failed-job costs.

### 10.4 Distributor — JOB ROUTER
- Select one or more workers according to task type and deadline.
- Dispatch independent shots, image variants, upscales and evaluation units in parallel.
- Keep dependent stages ordered: generate → verify → upscale → edit → package.
- Support region affinity for large assets and data-locality routing.
- Maintain idempotency, leases, deadlines, retries and cancellation.
- Never split a monolithic model inference across unrelated nodes unless its framework explicitly supports distributed execution.

### 10.5 Load balancer — CAPACITY EQUILIBRIUM
Balance across:
- region and provider;
- queue depth and active leases;
- GPU memory and compute capability;
- throughput and cold-start;
- price and approved budget;
- reliability and failure domains;
- contributor fairness and reserved capacity.

Use weighted scheduling with admission control, per-provider concurrency caps, circuit breakers, backpressure and exponential retry. Prevent a single popular provider or region from receiving all work. For a time-critical job, prefer a reliable nearby worker; for a non-urgent batch, allow slower donated capacity.

### 10.6 Reference implementation candidates
- Kubernetes Kueue / MultiKueue: queue admission, fair sharing, hierarchical quotas, resource flavors, multi-cluster dispatch and GPU device quotas.
- Ray / KubeRay: distributed task execution and workload-level orchestration where the workload is designed for it.
- Provider-native serverless APIs: adapter-based dispatch for RunPod, fal.ai and other compatible providers.
- BOINC: separate research adapter for permitted high-throughput scientific workloads, not a generic commercial GPU backend.
- Custom TOCE broker: canonical registry, policy engine, routing, cost ledger, verification and adapters. Do not force all volunteer networks into a Kubernetes model.

Kueue is a scheduler component, not a global provider marketplace. It can inform or support the execution layer, but TOCE still needs its own discovery, trust, policy and federation layers.

## 11. Regional decision policy

Routing order:
1. permission, legal eligibility and data classification;
2. exact model/runtime and hardware compatibility;
3. data residency and security requirements;
4. region proximity / transfer cost;
5. verified reliability and queue time;
6. total cost and budget;
7. fairness and provider diversity.

For public non-sensitive assets, global routing is permitted if terms allow. For personal, confidential, embargoed or rights-restricted material, use only approved trusted providers and allowed jurisdictions. The user's project data is never broadcast to volunteer nodes merely because they advertise spare capacity.

## 12. Global research references reviewed (7 December 2026)

- Salad Community Cloud: https://app.salad.io/salad-container-engine-community
- OpenGPU Network: https://opengpu.network/
- Nosana: https://nosana.com/
- Akash Network: https://akash.network/
- GPU region comparison directory (discovery aid; verify with provider): https://computecomparison.com/regions
- DeployGPU region and offer caveats: https://docs.deploygpu.ai/platform/regions
- EuroHPC access policy and free calls: https://www.eurohpc-ju.europa.eu/supercomputers/supercomputers-access-policy-and-faq_en
- Volunteer Computing for Everyone directory: https://vcomp.org/en/directory
- BOINC Central eligibility and workload requirements: https://boinc.berkeley.edu/central/scientist.php
- Distributive browser worker documentation: https://distributive.network/docs/worker-browser.pdf
- Kueue scheduling and MultiKueue: https://kueue.sigs.k8s.io/docs/overview/ and https://github.com/kubernetes-sigs/kueue

Regional coverage and provider claims are research leads. Actual availability, pricing, legal eligibility, model compatibility, security and performance must be checked against primary provider data at dispatch time.
