# TRAMPILLERA MEDIA NETWORK
## Public information and media network — foundation specification

**Product owner:** TRAMPILLERA MEDIA  
**Canonical page:** https://trampillera.com/media-network/  
**Public entry point:** https://trampillera.com/classic/  
**Status:** FOUNDATION / ARCHITECTURE MAP  
**Standard principle:** NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.

## 1. Purpose

TRAMPILLERA MEDIA NETWORK is the public-facing information and media network connecting editorial desks, geographic perspectives, broadcast formats, discovery tools and independent network modules.

It is a network map and integration layer, not a replacement for the Classic Portal and not a corporate administration console.

## 2. Product boundaries

- **Classic Portal** — public reader-facing entry point, editorial sections and feeds.
- **Media Network** — public directory and information architecture connecting the network's streams and modules.
- **CINDERELLA NEWS INDUSTRIES SYSTEM** — professional Enterprise News Framework + Design-System Platform for TRAMPILLERA MEDIA's editorial, research and intelligence workflows.
- **Corporate Control Plane** — authenticated internal administration and lifecycle management; not part of public navigation.

## 3. Editorial taxonomy

Primary desks:
- Home, World, Politics, Business, Markets
- Technology, Science, Territories, Culture
- Investigations, Opinion

Specialist topics may include geopolitics and security, energy and resources, climate and environment, health and medicine, space and aerospace, transport and logistics, education and knowledge, agriculture and food systems, people and society, and real estate and construction.

Topic taxonomy must remain extensible. A topic is not a geographic region, content format, source type or workflow state.

## 4. Geographic taxonomy

Global; continents and macro-regions; countries; territories; cities; localities.

Initial regional groupings:
- Europe
- North America
- Latin America
- Asia-Pacific
- Middle East
- Africa
- Central Asia
- Arctic and Antarctic

A story may have multiple geographic relationships where evidence supports them.

## 5. Content formats

Breaking News, News Report, Briefing, Feature Story, Editorial, Opinion, Interview, Investigation, Explainer, Analysis, Research Report, Special Report, Documentary, Case Study, Data Story, Event Report, Press Release and Official Statement.

## 6. Broadcast layer

Radio, Audio, TV and Video. Each media asset should carry a stable ID, title, format, language, creator/publisher, rights, duration or dimensions, publication date, source, provenance and related story IDs.

## 7. Source network

Source types may include news agencies, newspapers, digital media, government, institutions, research organizations, universities, companies, financial data providers, public records, RSS/Atom sources, video and audio sources, social sources and licensed providers.

Recommended source record:
- source_id, name, organization, source_type
- canonical_url, country, region, language
- topics, supported_formats, update_frequency
- rights_or_license, status, last_checked_at, last_successful_sync_at
- provenance and editorial notes

No connector should be represented as active until configured and tested.

## 8. News intelligence capability map

Target capabilities:
- Source Intelligence
- Event Detection and Story Clustering
- Duplicate Detection
- Entity Recognition and Relationship Graph
- Timeline Engine
- Fact and Claim Registry
- Trend Detection
- Geographic Intelligence
- Market Intelligence
- Media Monitoring
- Research Dossiers

These are capability definitions, not claims of deployed automation.

## 9. Canonical story model

A canonical story may link to multiple sources and formats without duplicating the underlying event.

Recommended fields:
- content_id, canonical_story_id, title, summary, content_type
- stream_ids, desk_id, region_ids, country_ids, locality_ids
- source_ids, entity_ids, event_id, related_content_ids
- media_asset_ids, language, original_language
- published_at, updated_at, verification_status
- rights, provenance, correction_history, archive_state

Translations and editorial adaptations should link to the original record while retaining their own language, authoring and revision metadata.

## 10. Editorial lifecycle

Source Intake → Triage → Verification → Editorial Assignment → Content Production → Editorial Review → Publication → Distribution → Update & Archive.

Publication state, verification state, rights and provenance are independent dimensions. PRODUCTION does not imply VERIFIED. UNVERIFIED does not mean FALSE.

## 11. Discovery and personal network

Target discovery surfaces:
- Quick, advanced and semantic search
- News, source, event, entity and archive search
- Media and research discovery
- My Network / My Feeds
- Daily briefings, alerts, watchlists, bookmarks and collections
- Newsletters, calendar, maps and reading lists

Personalized feeds must preserve source attribution and allow users to inspect why an item was included.

## 12. Connected modules

Classic Portal, CINDERELLA, Game Studio, Community, Worlds/Atlas, Exchange, Economy, Supermall/Shop, Connectors/RSS and My Network.

Modules retain independent product identities, ownership, data boundaries and release lifecycles. Shared navigation does not imply shared authentication or a single database.

## 13. Implementation phases

1. **Network directory:** public page, entry points, navigation and status taxonomy.
2. **Editorial foundation:** normalized desks, topics, regions, story records and archive.
3. **Source network:** source registry, RSS/Atom ingestion and connector contracts.
4. **Story intelligence:** clustering, entity graph, timelines, claim records and dossiers.
5. **Broadcast and media library:** radio/audio/video records, rights and provenance.
6. **Discovery and personalization:** search, alerts, watchlists, newsletters and My Network.
7. **Federated expansion:** commerce, exchange, community and additional modules.

## 14. Verification policy

Every capability must be labeled as one of:
- CONCEPT
- SPECIFIED
- DESIGNED
- IN DEVELOPMENT
- INTEGRATED
- STAGING
- PRODUCTION
- VERIFIED
- DEPRECATED

A public page may describe planned capabilities, but it must label them as roadmap or capability map. VERIFIED is reserved for a repeatable test with recorded evidence.

## 15. Core statement

Different worlds. Connected perspectives. One network. One world.
