# OLAMAQ / Magnitude — Pilot Assessment

**Status:** PREPARED · NOT DEPLOYED · NOT VERIFIED  
**Date:** 2026-12-21  
**Repository:** `trampillera-mona/trampillera`  
**Working branch:** `pilot/olamaq-magnitude-assessment`

## Purpose

Preserve an evaluation plan for Magnitude as a possible local inference engine in the OLAMAQ compute layer, with JARVISER Core consuming it through its documented API. This document is planning only. It does not install software, alter production services, provision infrastructure, or claim a successful test.

## Product identity (verified from official project sources)

Magnitude at [magnitude.dev](https://magnitude.dev/) is an open-source local inference engine. It profiles the host hardware, optimizes supported model execution for that hardware, and distributes model data across available GPU memory, system RAM, and SSD storage. It supports GPU-equipped systems and CPU-only systems; the project states there is no single fixed minimum hardware requirement. Model suitability and performance depend on the hardware and supported model family.

- Main project: https://github.com/magnitudedev/magnitude
- Official site: https://magnitude.dev/
- Official Docker documentation: https://github.com/magnitudedev/magnitude (see Docker docs)
- Official network/API documentation: https://github.com/magnitudedev/magnitude/blob/main/docs/api/network-access.mdx
- Official FAQ: https://github.com/magnitudedev/magnitude/blob/main/docs/faq.mdx

**Product distinction:** Magnitude inference engine (`magnitude.dev`) is separate from the Magnitude browser automation framework (`magnitude.run`, repository `magnitudedev/browser-agent`). Do not conflate them. Browser automation is not part of this inference pilot.

## TRAMPILLERA infrastructure observed during preparation

Render workspace: `My Workspace` (Frankfurt region services).

Relevant existing services:
- `trampillera` — Render web service, Free plan, Docker runtime, root directory `app/`, URL https://trampillera.onrender.com. This is production and MUST NOT be modified for this pilot.
- `trampillera-jarviser-pilot` — separate Render web service, Free plan, Docker runtime, command `node jarviser-pilot/server.js`, URL https://trampillera-jarviser-pilot.onrender.com. This is an existing simulation/pilot service, not evidence of an available GPU or dedicated inference host.
- Existing station UI: `app/jarviser-pilot/station/index.html`. Its interface currently identifies the local Ollama core and reports provider connectivity through the Pilot Console. It is a control/observability interface, not proof that a physical OLAMAQ compute node is connected.

Repository package metadata indicates Node.js >=22 in the main app. Existing production service uses Docker and auto-deploy is disabled. No deployment or configuration changes were made during this preparation.

## Important correction to the initial feasibility note

Do not treat a fixed 5 GB RAM minimum as a verified Magnitude requirement. The official project FAQ says there is no fixed minimum and that CPU-only operation is supported. The real decision must be based on Magnitude's own hardware profiling, supported model families, available RAM/VRAM, storage performance, and measured throughput.

A Render Free web service should not be assumed to be a suitable inference host: its available compute, memory, storage persistence, GPU access, process lifecycle, and network exposure must be checked against the current Render plan and Magnitude's deployment requirements before attempting installation. The existing Render Pilot should remain untouched.

## Proposed pilot topology

```
TRAMPILLERA ecosystem
        |
   JARVISER CORE
   routing / policy / approval
        |
   OLAMAQ provider adapter
        |
   Magnitude inference endpoint
        |
   supported local model(s)
```

Magnitude should be evaluated as an optional provider beside Ollama, not as an automatic replacement. Keep provider selection explicit and preserve the existing Ollama route.

## Phased test plan

### Phase 0 — Inventory (read-only)
- Identify the actual target host and operating system.
- Record CPU model/features, RAM, GPU model and VRAM, disk type/free space, and network topology.
- Confirm whether the host is the PCLite computer, a dedicated OLAMAQ machine, or a separately rented compute host.
- Check the current Magnitude release, install method, supported model families, and Docker/server documentation.
- Do not infer host hardware from the Render dashboard.

### Phase 1 — Isolated installation
- Install Magnitude only on a dedicated test host or disposable test environment.
- Do not install it into the production `trampillera` container.
- Do not modify the existing `trampillera-jarviser-pilot` service.
- Keep model files on a clearly identified storage location; check persistence and capacity first.
- Keep the inference endpoint bound to localhost/private network initially. Do not expose it publicly.
- Store any API key as a secret; never commit keys to Git.

### Phase 2 — Baseline tests
Record real measurements, not estimates:
- Installation and startup outcome.
- Hardware profile reported by Magnitude.
- Model name, exact quantization, and supported-family status.
- Model load time and first-token latency.
- Prompt processing and generation throughput (tokens/sec).
- Peak RAM, VRAM, and disk activity.
- Stability over repeated prompts and concurrent requests.
- CPU-only behaviour if no supported GPU is available.

### Phase 3 — API integration test
- Verify the documented OpenAI-compatible inference API locally.
- Record the exact base URL, model ID, and authentication method in a local secret/config store, not in Git.
- Add an optional Magnitude provider adapter to JARVISER only after the standalone endpoint passes.
- Preserve Ollama as the existing provider and fallback.
- Require explicit human approval before any change to a live provider route.

### Phase 4 — Decision
Use evidence-based statuses:
- `VERIFIED` — repeatable test with captured measurements.
- `TESTED_LIMITED` — starts and responds, but with documented limitations.
- `NOT_SUPPORTED` — a confirmed compatibility blocker.
- `NOT_VERIFIED` — insufficient evidence or no test run.
- `NOT_DEPLOYED` — no installation or live integration has occurred.

## Acceptance criteria

A pilot is successful only when:
1. Magnitude starts on the identified host.
2. A supported model loads and returns a real response.
3. Resource usage and throughput are recorded from the host.
4. API access works from a local test client.
5. The JARVISER adapter can call it without changing the existing Ollama route.
6. No production service, database, or unrelated application is changed.

## Rollback

Because the first pilot is isolated, rollback means stopping and removing only the dedicated test instance and its explicitly allocated test model files. Do not alter production Render services, the production database, or shared application configuration.

## Current outcome

**Prepared only.** No Magnitude installation, model download, API connection, Render deployment, production change, or performance benchmark has been performed. Next required input is identification/access to the actual OLAMAQ test host and its hardware inventory.
