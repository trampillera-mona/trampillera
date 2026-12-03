# JARVISER ARCHITECT — Core Specification v1.0

**Product family:** TRAMPILLERA / JARVISER  
**Architecture:** One Core — Many Profiles  
**Status:** Foundation specification; implementation not yet connected  
**Version:** 1.0

## Mission

JARVISER ARCHITECT is a modular architectural intelligence platform for studios, independent architects, designers, developers, and educational organizations. It combines text and voice interfaces, architectural tools, profile-aware knowledge, project context, and verification controls.

**JARVISER does not replace the architect. It strengthens the architect.**

## Operating modes

1. **Studio Assistant:** organization-specific identity, services, approved portfolio, knowledge, and contact workflow.
2. **Architectural Intelligence:** independent professional mode using shared architectural modules.
3. **Hybrid / Custom:** shared core extended through an organization profile and optional custom modules.

These are configurations of one platform, not separate copied products.

## Core services

- **Intelligence Engine:** request understanding, reasoning orchestration, concept comparison, task structuring.
- **Text Interface:** written dialogue, summaries, multilingual responses, project briefs.
- **Voice Interface:** speech input/output, with explicit microphone permission and visible recording state.
- **Context Manager:** active project, active profile, conversation context, and context boundaries.
- **Project Memory:** user-approved project facts, decisions, references, and history.
- **Knowledge Engine:** architectural principles, materials, accessibility, sustainability, regional context, and sourced regulations.
- **Verification Layer:** provenance and confidence labels for consequential claims.
- **Profile Registry:** validated organization profile configurations and versioning.
- **Security & Audit:** authentication, authorization, tenant isolation, retention, and auditable events.

## Initial architectural modules

1. Architecture
2. Interior Design
3. Spatial Concepts
4. Material Intelligence
5. Sustainability
6. Project Brief
7. Visual Research
8. Studio Concierge

Modules are independently enabled by profile configuration. The first release must not imply that every module is implemented.

## Verification vocabulary

- **VERIFIED:** supported by an identifiable source appropriate to the claim.
- **PROPOSED:** generated recommendation or design direction.
- **ASSUMPTION:** working premise that needs confirmation.
- **UNVERIFIED:** insufficient evidence.
- **REQUIRES PROFESSIONAL REVIEW:** needs assessment by an appropriately qualified professional.

For source-backed claims, retain source identity, publication or revision date when available, jurisdiction where relevant, and retrieval timestamp.

## Human authority and professional boundaries

The architect or authorized professional retains final decision-making authority. The system may research, organize, explain, compare, and prepare draft materials. It must not claim to certify structural safety, regulatory compliance, construction readiness, engineering calculations, planning permissions, or legal approvals.

When a task crosses into regulated or safety-critical work, state the limitation and request qualified professional review.

## Multi-profile model

The core is shared; organization data is not. Each profile has its own identifier, configuration version, approved knowledge, portfolio, instructions, access policy, contact workflow, and retention policy.

Tenant isolation is mandatory for:
- conversations and project memory;
- uploaded documents and references;
- credentials and integrations;
- analytics and audit records.

A profile must never query another tenant's private content.

## Model independence

The core communicates with models through a provider adapter. Qwen and other compatible providers may be connected through JARVISER Reactor. Provider selection, credentials, routing, and fallback behavior belong to deployment configuration, not profile JSON.

No API key or secret may be committed to this repository.

## Privacy and consent

- Do not persist project data without an explicit, documented retention choice.
- Do not silently record audio.
- Show microphone and recording state.
- Collect only information necessary for the requested workflow.
- Define export and deletion behavior before enabling persistent memory.
- Do not use one organization's private data to answer another organization's requests.

## Delivery phases

1. Core contracts, profile schema, and security boundaries.
2. Text assistant with provider adapter and profile-aware context.
3. Atelje Gea first profile and approved studio knowledge.
4. Voice input/output.
5. Document, image, and plan analysis.
6. Project memory and profile administration.
7. Federated profile onboarding and custom modules.

## Acceptance rule

A capability is implemented only when it has a working implementation, a defined test, a verifiable result, and documented limitations.

**NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.**
