# TRAMPILLERA Universal Media Template — Reference Sample

**Reference ID:** TMP-MEDIA-TEMPLATE-REF-001  
**Status:** Design baseline / prototype specification  
**Date:** 2026-12-01

## Purpose

A reusable, multi-page media framework for TRAMPILLERA editorial and industry verticals. This is a structural and visual reference, not a finished news service and not evidence that external feeds, broadcasts, or verification integrations are connected.

## Visual direction: Industrial Mirror / Steel Broadcast

- Graphite-black foundations and titanium/steel-grey surfaces.
- Frosted translucent panels with restrained reflections and fine borders.
- Ice-white typography and muted blue-steel secondary information.
- Signal red reserved for LIVE, BREAKING, urgent editorial attention, and active states.
- Avoid military-green styling so the identity remains suitable for aerospace, maritime, technology, production, markets, research, and people.

### Design tokens

| Token | Value | Use |
|---|---|---|
| Graphite | #111519 | Main background |
| Deep steel | #20282E | Secondary background |
| Steel | #343D44 | Panel surface |
| Titanium | #77838B | Borders and metadata |
| Mirror silver | #C6CED2 | Highlights |
| Ice white | #E8EDF0 | Primary text |
| Signal red | #A9232E | LIVE / BREAKING / attention |
| Dark red | #72232B | Pressed and deep accent |
| Blue steel | #53636D | Secondary accent |

## Universal module inventory

1. Header and identity
2. Global navigation and section navigation
3. Hero / lead story
4. Live player and playlist
5. News desk and editorial cards
6. Topic taxonomy and filters
7. Multimedia gallery
8. Live / event ticker
9. Programme schedule
10. Archive and search
11. Editorial intake and review desk
12. Translation and theme controls
13. World / industry map placeholder
14. Footer with mini-map, contacts, and social destinations

## Editorial processing pipeline

Source intake → content extraction → topic classification → duplicate detection → provenance and date checks → cross-source comparison → editorial review → publication.

Statuses must remain explicit:
- VERIFIED: passed the configured verification criteria; criteria and evidence must be inspectable.
- UNVERIFIED: not yet sufficiently corroborated.
- DISPUTED: credible sources conflict.
- EDITORIAL REVIEW: awaiting a human decision.

A source being present on a trusted page does not automatically verify every claim in that source. AI may assist research and classification; a human editor retains publication authority.

## Defence Industry Live vertical

Sections: Aerospace Industry, Maritime & Shipbuilding, Defence Technology, Electronics & Robotics, Industrial Production, Defence Markets, International Events, Research & Development, People & Companies, Strategy & Analysis.

Proposed daily schedule (local time to be configured): 08:00 Defence Industry Morning; 10:00 Industry Monitor; 12:00 Technology Frontier; 14:00 Global Defence Forum; 16:00 Maritime & Aerospace; 18:00 Defence Industry News; 20:00 Defence Industry Live; 22:00 Media Night.

## Prototype boundaries

The first prototype may contain clearly labelled illustrative stories and local text-paste parsing. It must not claim to have a live broadcast, connected RSS/API feeds, verified news, or a production newsroom. External source ingestion requires the editor-approved source URL(s), licensing/robots review, and a server-side fetch/parser with domain allow-list, timeouts, size limits, sanitization, deduplication, audit trail, and human approval.

## Governing principles

**INFORMATION IS NOT VERIFICATION.**  
**JARVISER STRENGTHENS HUMAN JUDGMENT.**  
**THE FINAL WORD BELONGS TO THE EDITOR.**  
**NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.**
