# JARVISER ARCHITECT — Organization Profile Specification v1.0

## Purpose

A profile configures the shared JARVISER ARCHITECT core for one organization or independent professional. Profiles are configuration packages, not independent model instances.

## Required profile fields

- `profile_id`: stable, unique identifier.
- `schema_version`: profile contract version.
- `display_name`: public profile name.
- `profile_type`: studio, independent_professional, developer, education, or custom.
- `default_locale` and `supported_locales`.
- `identity`: approved description and communication style.
- `services`: approved service catalogue.
- `enabled_modules`: modules available to this profile.
- `knowledge_sources`: approved, scoped knowledge references.
- `portfolio`: approved projects only.
- `handover`: human contact and inquiry workflow.
- `privacy`: consent and retention policy.
- `capabilities`: explicitly enabled interaction capabilities.

## Data ownership and isolation

Every conversation, project, upload, memory item, and audit event must carry the profile/tenant scope on the server side. A client-supplied profile identifier is not authorization. The backend must resolve the authenticated user's permissions and enforce tenant scope on every read and write.

## Content trust

Profile content is untrusted input until reviewed and approved by an authorized profile administrator. Portfolio entries require explicit approval. Illustrative imagery must be labelled as illustrative and must never be represented as completed client work.

## Extension rules

Profiles may enable existing core modules and provide approved knowledge. They must not override global safety, privacy, verification, or human-authority rules. Custom instructions are subordinate to core policy.

## First profile

`ATELJE_GEA` is the first reference profile. Its initial service categories are:
- Architecture
- Interiors
- Spatial Concepts

The current website descriptions can be used as draft public copy, but studio-specific portfolio, claims, contact details, pricing, and project history require studio confirmation before being treated as authoritative.
