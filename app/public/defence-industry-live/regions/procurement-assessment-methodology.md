# DIL — Defence Procurement & Industrial Assessment (DPIA)
Version 1.0 · Draft standard · 8 December 2026

## 1. Purpose and boundaries
DPIA is a transparent, evidence-led framework for comparing suppliers, industrial products and public procurement records. It supports analysts and authorised procurement bodies; it does not make purchasing decisions.

For defence-related goods, the workspace is limited to public, non-operational industrial and procurement information. It must not rank lethality, targeting, engagement tactics, combat performance optimisation or methods to increase harm.

## 2. Mandatory record normalisation
Every comparison must state product class, model, variant and configuration; quantity, delivery geography and procurement scope; price, currency, price date, tax/shipping inclusion and contract scope; source URL, publisher, publication date and retrieval date; whether a statement is independently verified, supplier-declared or editorially inferred; known exclusions, missing fields and confidence.

Records that are not like-for-like must be marked NOT_COMPARABLE; do not fill missing data with estimates presented as facts.

## 3. Evaluation dimensions
1. Requirements and standards compliance — mandatory pass/fail gates before weighted scoring.
2. Technical conformity and documented quality — declared specifications, certificates and independent test evidence.
3. Reliability and maintainability — published warranty, service intervals, repairability and support arrangements.
4. Acquisition cost — comparable configuration and contract scope only.
5. Total cost of ownership — acquisition, training, spares, maintenance, support, infrastructure and disposal over a declared period.
6. Delivery and production capacity — disclosed lead times, backlog, delivery milestones and capacity evidence.
7. Manufacturer and industrial provenance — legal manufacturer, assembly location, component origin and traceability.
8. Interoperability — documented interfaces, standards, version compatibility and integration requirements.
9. Cybersecurity and data governance — public certifications, vulnerability handling, update policy and data-processing terms.
10. Legal, export-control and sanctions compliance — jurisdiction-specific review by qualified counsel.
11. Supply-chain resilience — single-source dependencies, continuity planning, repair and spare-parts availability.
12. Environmental, safety and end-of-life obligations — documented compliance, disposal and hazardous-material disclosures.

## 4. Scoring method
Use a two-stage model. Stage A: mandatory compliance gates. A failed or unassessed mandatory requirement cannot be compensated by a high weighted score. Stage B: weighted comparative assessment of eligible records.

Weights must be set and published by the buying authority before examining supplier scores. There is no universal DIL weighting. Any illustrative weighting is a template only and must be adapted to the lawful procurement procedure.

Each criterion receives a score or NOT_ASSESSED, evidence grade, assessor identity and qualification scope, rationale, date and methodology version.

Never convert missing evidence into a zero-quality finding. Use NOT_ASSESSED or EVIDENCE_MISSING. Do not publish a composite score without underlying criteria, weights, confidence and limitations.

## 5. Evidence grades
- A — INDEPENDENT_PRIMARY: independent test/certification or authoritative public record directly supports the claim.
- B — OFFICIAL_PRIMARY: official contract, regulator, government or manufacturer primary document; manufacturer claims remain identified as claims.
- C — CREDIBLE_SECONDARY: reputable reporting or specialist analysis with traceable sourcing.
- D — UNCONFIRMED: unattributed, promotional, social or otherwise insufficiently corroborated.
- CONFLICTED: material sources disagree.
- MISSING: no adequate evidence located.

Editorial state and evidence grade are separate fields. VERIFIED, UNVERIFIED and HOLD must not be conflated with expert score.

## 6. Expert panel and role separation
Required disciplines depend on product category: systems/materials/electrical/software engineers as relevant; quality assurance, testing and certification specialists; manufacturing, logistics and supply-chain specialists; procurement and lifecycle-cost economists; interoperability and standards specialists; cybersecurity and data-governance specialists; legal, export-control and sanctions counsel; independent laboratories or test bodies; sector analysts and regional industrial researchers.

Role separation: (1) supplier submits evidence and declares interests; (2) DIL intake staff check completeness and provenance, not technical truth; (3) qualified independent reviewers assess only within declared competence; (4) procurement analysts normalise and compare records; (5) an authorised committee reviews the dossier and records reasoning; (6) the competent public authority makes the final decision under applicable law.

DIL must not fabricate experts, credentials, certifications, institutional affiliations or endorsements. An expert profile is not VERIFIED until identity, qualifications and relevant experience have been checked against reliable records.

## 7. Independence and conflicts
Every reviewer must disclose financial, employment, advisory, family or other material interests relevant to the supplier or procurement. Record recusal decisions. Suppliers may correct factual errors but may not edit independent assessments. Sponsored content must be labelled and excluded from independent scoring unless independently substantiated.

## 8. Audit trail and review
Append-only version history must record original evidence and source snapshot/hash where lawful; changes to claims, scores, weights and reviewer assignments; author, reviewer, timestamp and reason; dissenting opinions and unresolved questions; approval, rejection, suspension or withdrawal decisions.

Corrections create a new version; they do not erase the prior record. A missing journal entry is NOT_RECONCILED / EVIDENCE_MISSING, not proof of misconduct.

## 9. Publication and access
Public: methodology, source citations, public facts, limitations and non-sensitive conclusions. Professional: structured comparison and additional public technical documentation. Expert: reviewer workspaces and evidence review, subject to access control and conflict rules. Institutional: procurement dossier workflow and approval records, still limited to information the user is authorised to access.

No classified, restricted, export-controlled or unlawfully obtained information is accepted into the public workspace. Access tiers do not themselves authorise access to protected information.

## 10. Governance
The system produces decision support, not an award recommendation that substitutes for the authority's statutory process. Human approval remains mandatory. Every published dossier must show methodology version, review date, evidence status, conflicts, limitations and responsible approving role.

## 11. Implementation status
This document defines the proposed standard. It does not certify any supplier, product, expert or procurement. Operational workflow, verified expert registry, legal review and production data integrations remain future implementation phases.

## 12. Reference standards and source governance
- United Nations Statistics Division, M49 country-or-area table: https://unstats.un.org/unsd/methodology/m49/overview/ . M49 is a statistical geography classification; the UN states that groupings do not imply political or other affiliation.
- ISO 3166-1:2020 official standard page: https://www.iso.org/standard/72482.html . The standard was confirmed in 2025; use the official maintenance agency for current codes.
- ISO Country Codes Collection: https://www.iso.org/publication/PUB500001.html . Confirm reuse and licensing terms before redistributing ISO-maintained tables.

The 195 and 249 figures are reference counts with different scopes, not interchangeable totals. Record the source snapshot date and do not claim a complete DIL gazetteer until the underlying records have been imported, reconciled and reviewed.
