# Proposed FMCIA Core Manifest Catalogue

**Status:** DECLARATIVE PROPOSALS ONLY — NOT REGISTERED, CONFIGURED, ENABLED OR RUNNING.

These manifests establish stable candidate identities and responsibility boundaries for review and future Core Registry validation. Their presence in Git does not grant permissions, create service identities, connect models, or start workers.

| Manifest | Candidate core | Lifecycle | Purpose |
|---|---|---|---|
| `jarviser.core.json` | JARVISER CORE | PROPOSED | Coordination, routing and governance |
| `rima.serendipity.json` | RIMA SERENDIPITY | PROPOSED | Research and strategic intelligence |
| `olamaq.execution.json` | OLAMAQ | PROPOSED | Compute/resource and execution fabric |
| `laminaria.resilience.json` | LAMINARIA | PROPOSED | Resilient information and verification workflow |
| `verification.evidence.json` | VERIFICATION / EVIDENCE CORE | PROPOSED | Provenance, evidence and review records |
| `security.policy.json` | SECURITY CORE | PROPOSED | Identity and policy evaluation |
| `domain.core.template.json` | DOMAIN CORE TEMPLATE | PROPOSED | Template for product-owned specialist cores |
| `media.domain.json` | TRAMPILLERA MEDIA DOMAIN CORE | PROPOSED | Media and editorial workflows |
| `luximmo.domain.json` | LUXIMMO DOMAIN CORE | PROPOSED | Real-estate discovery and market intelligence |
| `dil.domain.json` | DEFENCE INDUSTRY LIVE DOMAIN CORE | PROPOSED | Public industrial and regional analysis |
| `webcodepath.domain.json` | WEBCODEPATH DOMAIN CORE | PROPOSED | Learning paths and educational artifact quality |
| `maritime.domain.json` | SDT5D MARITIME DOMAIN CORE | PROPOSED | Public maritime and ocean-environment context |

## Review rules

1. Validate every file against `schemas/federated-core-manifest-v1.schema.json` before use.
2. A manifest is descriptive data, never an executable instruction or permission grant.
3. The owning product/team must approve purpose, data ownership, capabilities and dependencies.
4. Replace the domain template with product-specific declarations only after a domain audit.
5. Do not mark a core REGISTERED, CONFIGURED, ENABLED or HEALTHY until the corresponding runtime evidence exists.
6. Any runtime registry must independently enforce identity, policy and receiver-side authorization.

The first implementation target is a read-only registry that loads and validates these declarations without executing them.
