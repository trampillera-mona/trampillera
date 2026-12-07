# Technology adoption map

This is a research shortlist, not a declaration that these projects are already integrated. Confirm current project status, versions, license and compatibility at the time a work item is opened.

## Candidate foundations

| Area | Candidate | Potential TRAMPILLERA use | Adoption condition |
|---|---|---|---|
| Container runtime | Linux containers / OCI ecosystem | Isolated build and workload packaging | Use supported runtime; verify isolation and host configuration |
| Container orchestration | Kubernetes (CNCF) | Multi-node execution and service orchestration at a later scale | Do not introduce cluster complexity before workload demand justifies it |
| Batch admission and fairness | Kueue (CNCF) | Queue admission, quotas, fair sharing and multi-cluster dispatch | TOCE still needs its own provider discovery, trust, policy and settlement layers |
| Distributed task execution | Ray / KubeRay | Independent media jobs, evaluation and batch processing | Validate task model, failure handling and resource accounting |
| Supply-chain metadata | SPDX (Linux Foundation project) | SBOM and license inventory exchange | Generate and verify SBOMs for actual build artifacts |
| Supply-chain security | OpenSSF projects | Dependency, source and build integrity controls | Select specific tools against a threat model; avoid checkbox security |
| Observability | OpenTelemetry (CNCF) | Standardized traces, metrics and logs across services | Keep secrets and personal data out of telemetry |
| Embedded / edge Linux | Yocto Project | Reproducible custom Linux images for dedicated edge nodes | Only if a real hardware deployment requires a custom image |
| Real-time / embedded systems | Zephyr (Linux Foundation project) | Possible device-side controllers and sensors | Separate from general-purpose server compute; assess hardware needs |
| Media processing | FFmpeg | Transcoding, remuxing, probing and validation | Preserve licensing obligations and build configuration notices; verify codecs actually compiled in |

## Priority order

### P0 — adopt now as engineering practices
- Maintain a dependency inventory and record exact versions.
- Generate an SBOM for release artifacts.
- Record license and attribution metadata.
- Pin reproducible build inputs where practical.
- Keep secrets out of source control, logs and public artifacts.
- Add automated tests and artifact validation to each module.

### P1 — prototype in isolated environments
- OpenTelemetry instrumentation for JARVISER, TOCE and AQUARELLE service boundaries.
- Kueue concepts for queue admission, quotas and fair-share policy.
- OCI-compatible packaging for portable workers.
- FFmpeg/FFprobe worker contract for media conversion, with explicit input/output validation.

### P2 — only when measured demand warrants it
- Kubernetes / multi-cluster control plane.
- Ray or KubeRay for workloads that benefit from distributed task execution.
- Yocto or Zephyr for dedicated edge devices.
- Additional regional compute adapters and provider integrations.

## TOCE relationship

TOCE is not a generic Kubernetes scheduler and not a public compute marketplace yet. It requires its own:
- opt-in provider and node registry;
- identity, trust and attestation model;
- region, residency, sanctions and legal policy;
- workload capability and privacy classification;
- cost estimate, budget and explicit approval;
- lease, heartbeat, queue and cancellation lifecycle;
- provider-specific adapters;
- artifact verification and metering;
- dispute, credit and settlement records.

Kueue or another scheduler may later be used behind the TOCE broker for admission and dispatch. It does not replace the broker's marketplace, trust, commercial or governance responsibilities.

## Research record template

For each candidate, record:
- canonical project and upstream URL;
- governance/foundation affiliation (verified);
- latest stable release and date (checked at research time);
- license and SPDX identifier;
- supported platforms and runtime requirements;
- security advisories and maintenance signals;
- integration cost and operational burden;
- test plan and pass/fail evidence;
- decision: adopt / prototype / defer / reject.

Never infer current versions, affiliation, security status or license from a third-party directory alone.
