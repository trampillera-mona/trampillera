# JARVISER REALTOR — Approved Knowledge Base

Knowledge is versioned in Git. Production retrieval must only expose approved material from the tenant's authorized knowledge scope.

## Structure
- 00-governance/: trust, provenance, review and escalation rules.
- 01-glossary/: controlled real-estate terminology.
- 02-client-guides/: buyer, seller, tenant and landlord guidance.
- 03-agency-operations/: listing review, client qualification and agent procedures.
- 04-market-methodology/: price-basis and statistical interpretation rules.
- 05-spatial-methodology/: geospatial interpretation and location precision.
- 06-media-rights/: media provenance and licensing.
- 07-evaluation/: test questions and expected answer principles.

## Publication states
DRAFT → REVIEW → APPROVED → DEPRECATED. AI must not retrieve DRAFT or REVIEW documents in production.

## Ingestion metadata
Every knowledge document must carry document_id, version, owner, source, rights_status, reviewed_by, reviewed_at, status and tenant_scope.

No uploaded document, model output or external webpage is automatically authoritative. JARVISER supports human judgment; it does not replace it.
