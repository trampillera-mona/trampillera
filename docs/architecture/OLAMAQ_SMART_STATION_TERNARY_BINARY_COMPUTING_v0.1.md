# OLAMAQ SMART STATION
## TERNARY / BINARY COMPUTING — Efficient AI & Low-Power Inference

**Project owner:** TRAMPILLERA ecosystem  
**System domain:** OLAMAQ — local compute, model runtime, memory and energy management  
**Intelligence integration:** JARVISER CORE  
**Document:** Architecture Foundation v0.1  
**Status:** CONCEPT / ARCHITECTURE PROPOSAL — no hardware implementation or production runtime is claimed.

---

## 1. Mission

OLAMAQ SMART STATION is a proposed modular local-AI device and software platform. It combines conventional binary computing with software-level ternary neural-network techniques to run suitable AI workloads locally, reduce dependence on remote inference, and measure energy and memory efficiency.

**Design principle:** select the most appropriate compute path for each workload rather than forcing every task through one model or accelerator.

The initial objective is to evolve the existing smart-speaker-style 3D concept into a testable local-AI station. The original Three.js virtual station has now been located in the current repository at `app/jarviser-pilot/station/index.html`, with a JARVISER Pilot Console and server-side Ollama API bridge. Its source has been audited; live visual QA and a successful local-model connection remain unverified. See [OLAMAQ Virtual Station Audit v0.1](OLAMAQ_VIRTUAL_STATION_AUDIT_v0.1.md).

## 2. Terminology and technical boundary

### Binary computing

The conventional digital platform uses binary hardware and software:
- CPU and operating system;
- RAM and persistent storage;
- device control, networking and application runtime;
- conventional CPU/GPU/NPU inference;
- audio input/output and peripheral management.

Binary logic is based on two logical states, conventionally represented as 0 and 1.

### Ternary computing

The first research target is **ternary-weight neural-network inference**, including compatible implementations of BitNet-style models whose quantized weights can take the values **−1, 0, +1**.

This is a model representation and arithmetic strategy. In the initial prototypes, ternary weights are stored, packed, decoded and processed on ordinary binary CPUs/GPUs. It does **not** imply a native ternary processor, ternary memory cells, or a custom semiconductor.

### Hybrid computing

A workload scheduler may route tasks between:
- conventional binary models and runtimes;
- ternary-weight models and compatible inference runtimes;
- optional GPU/NPU acceleration where supported;
- remote providers only when explicitly configured and permitted.

The scheduler must consider model capability, latency, memory, energy, privacy, availability and task complexity. Ternary inference is not assumed to be faster or more efficient on every device; each implementation must be benchmarked.

## 3. Logical architecture

```text
TRAMPILLERA TECHNOLOGY ECOSYSTEM
              |
       OLAMAQ SMART STATION
              |
  +-----------+-------------------+
  |                               |
BINARY COMPUTE                TERNARY AI
CPU / OS / RAM                Quantized model weights
Storage / I/O                 e.g. -1, 0, +1
  |                               |
  +---------------+---------------+
                  |
        HYBRID INFERENCE ENGINE
   workload routing / runtime selection
   resource limits / fallback / telemetry
                  |
            JARVISER CORE
   intent / orchestration / policy / audit
                  |
      TOOGLE · RIMA · TOCE · local apps
```

This is a target logical architecture, not a statement that these components are currently integrated or running.

## 4. Proposed hardware and software modules

| Module | Responsibility | Initial implementation boundary |
|---|---|---|
| BINARY HOST | Main compute platform and operating system | Existing off-the-shelf CPU platform |
| TERNARY CORE | Ternary model loading and inference | Software runtime on binary hardware |
| HYBRID SCHEDULER | Selects an eligible runtime for each task | Rules-based first version; measurable policy |
| LOCAL MODEL STORE | Model files, tokenizers and metadata | Local SSD; checksums and version records |
| KNOWLEDGE STORE | User-approved local documents and indexes | Separate from model weights; access-controlled |
| VOICE ENGINE | Speech recognition, wake interaction and speech output | Pluggable local components; hardware TBD |
| NETWORK BRIDGE | Optional access to external services | Explicit allow-list and visible connection state |
| POWER MANAGER | Power, thermal and workload telemetry | OS/hardware sensors where available |
| JARVISER ADAPTER | Governed task interface to JARVISER CORE | Versioned API contract; not yet implemented |

The names above are proposed module boundaries. They do not certify that dedicated NPU, microphone array, speaker, battery, removable cartridge, or other physical components already exist.

## 5. Workload routing policy

The first scheduler should be conservative and explainable.

1. Classify the task and identify minimum capability requirements.
2. Check which local models and runtimes are installed and compatible.
3. Check available RAM/VRAM, thermal headroom and configured power limits.
4. Prefer a local runtime when it meets the quality and latency requirements.
5. Use ternary inference only when the selected model/runtime supports the task.
6. Escalate to a larger local model or an explicitly enabled remote provider when necessary.
7. Record the route, model/runtime version, duration, resource measurements and fallback reason without logging private prompts by default.

A low-power mode may reduce concurrency, context length, model size or response speed. It must not silently reduce safety, source verification or access controls.

## 6. Integration with the TRAMPILLERA ecosystem

- **OLAMAQ:** compute runtime, local models, storage and energy/resource management.
- **JARVISER CORE:** orchestration, task policy, routing, approvals and audit.
- **TOOGLE:** search and knowledge interface; external source access remains governed by its own connectors.
- **RIMA:** research and analysis workloads.
- **TOCE:** future compute discovery and exchange integration, subject to separate implementation and trust controls.

The station must remain useful as a local device even when external services are unavailable. Remote access is optional, explicit and distinguishable from local execution.

## 7. Development roadmap

### Phase 0 — Recover and audit the existing 3D prototype · SOURCE FOUND
- Preserve `app/jarviser-pilot/station/index.html` as the existing baseline; do not recreate or replace it.
- Preserve its provenance and related Pilot Console/server integration.
- The current source includes one virtual OLLAMA LOCAL CORE cartridge and an animated hardware bay.
- The 80 × 120 × 160 mm bay and approximately 47 × 82.5 × 117 mm cartridge envelopes are virtual scene dimensions only; physical fit remains UNKNOWN.
- Complete live browser QA and verify the Ollama endpoint before changing the design.

### Phase 1 — Binary local-AI baseline
- Run a supported local inference runtime on available hardware.
- Record the exact CPU, RAM, operating system, model, runtime and configuration.
- Test text inference first; add voice only after the baseline is stable.

### Phase 2 — Ternary model experiment
- Select a documented ternary-weight model and compatible inference implementation.
- Verify model provenance, license, architecture and runtime compatibility.
- Benchmark against a suitable binary-precision baseline on the same hardware and task set.

### Phase 3 — Hybrid scheduler
- Implement task eligibility, routing, fallback and resource limits.
- Expose the selected execution path to the user.
- Add tests for unavailable runtimes, insufficient memory, thermal limits and network loss.

### Phase 4 — Device integration
- Map the audited 3D concept to realistic component envelopes and thermal/acoustic constraints.
- Validate microphone, speaker, cooling, power and storage requirements.
- Treat removable compute cartridges as a mechanical/electrical research item, not an assumed feature.

### Phase 5 — JARVISER integration
- Connect through a versioned, authenticated local API.
- Require explicit policy for remote calls and sensitive data.
- Add health, audit and operator controls before wider integration.

## 8. Benchmark and acceptance criteria

Every comparison must use the same device, task set, prompt/context, output limit and measurement method where applicable.

Record at minimum:
- model and runtime identifiers, versions and licenses;
- hardware configuration and operating-system version;
- cold-start and warm-start latency;
- time to first token and tokens per second;
- peak RAM and VRAM;
- CPU/GPU/NPU utilization;
- energy per request or measured average power and duration;
- temperature and throttling;
- output quality on a fixed evaluation set;
- failures, fallbacks and network dependency.

No generic performance or energy-saving percentage is promised. A ternary configuration is accepted only when measured results demonstrate a useful trade-off for the intended workload.

## 9. Security, privacy and governance

- Local execution must be clearly distinguished from remote inference.
- No model, connector or remote endpoint may be silently added or enabled.
- Keep credentials outside source control and client-side bundles.
- Restrict local API access; authenticate privileged operations.
- Separate model files, user knowledge, logs and configuration.
- Make retention and telemetry policies explicit; default to not retaining raw prompts and audio.
- Require human approval for consequential external actions.
- Treat retrieved documents and model outputs as untrusted until validated.
- Report states honestly: CONCEPT, PROTOTYPE, LIVE and VERIFIED are distinct.

## 10. Current status and non-claims

| Capability | Status |
|---|---|
| Product direction and hybrid binary/ternary concept | CONCEPT |
| Architecture foundation document | DOCUMENTED |
| Existing 3D model source located in this repository | VERIFIED IN MAIN |
| Local binary inference on target station hardware | NOT VERIFIED |
| Ternary model inference on target station hardware | NOT VERIFIED |
| Hybrid task scheduler | NOT IMPLEMENTED |
| Dedicated ternary silicon | NOT IMPLEMENTED |
| JARVISER Pilot Console and Ollama API bridge | IMPLEMENTED IN SOURCE; LIVE CONNECTION NOT VERIFIED |
| Energy-efficiency improvement | NOT MEASURED |

**No simulated success. Only verified results.** This document establishes a research and engineering direction; it does not claim a working device, a custom chip, or a completed AI runtime.

## 11. Immediate next action

Visually verify the existing deployed 3D station and its Pilot Console integration, then establish a binary local-inference baseline on available hardware. Only after those checks should the team select the first ternary model and define a measurable hybrid-computing experiment.
