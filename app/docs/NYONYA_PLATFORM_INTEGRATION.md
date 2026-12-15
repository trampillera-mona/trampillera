# NYONYA.NEWS — Platform Integration Notes

## Product decision
NYONYA.NEWS is the single public regional project identity for Melaka, Malaysia. The TOOGLE codebase is retained as an internal search/discovery component and is not promoted as a separate public product.

## Current implementation in this branch
- Public regional landing page: `/nyonya/`
- Embedded discovery workspace: all sources, news, research, business, places/maps and JARVISER AI modes.
- Search adapters reuse the same public datasets already used by the TOOGLE prototype: Wikipedia, OpenAlex, GDELT and Wikidata.
- Newsroom adapter reads the existing `GET /api/v1/news` feed and filters returned records for `country_code=MY` client-side, because Malaysia is not currently in the API's supported country filter list. The API returns only VERIFIED + PUBLISHED items with approved source rights. Empty results are reported as unavailable/none matched, never as proof that no news exists.
- AI requests use the existing same-origin `POST /api/ai/chat` JARVISER route. The page does not claim Ollama is active or that every request is model-backed.
- District shortcuts cover Melaka Tengah, Alor Gajah and Jasin.
- Radio, TV, Press, Memory Studio, Discover, Culture, Business, Stay, Food, Events and LUXIMMO are presented as project directions, not as live services unless independently connected and verified.

## TOOGLE preservation and public routing
The existing `app/public/toogle/` implementation is retained unchanged as source material. The integration branch adds a server-side redirect from public `/toogle/*` routes to `/nyonya/#intelligence`; it does not delete TOOGLE assets or its vertical implementations.

## Evidence and limitations
- Search is federated discovery over selected open datasets, not a complete web crawler or search index.
- External providers can be unavailable or rate-limited.
- Search snippets are leads; source documents must be reviewed.
- The Source Compass is not an automated fact-checker.
- The map mode currently returns structured place knowledge and external map handoffs; it is not a proprietary live GIS engine.
- Business discovery is not a verified commercial registry.
- No customer, listing, editorial, booking, broadcast or payment operation is performed by this landing page.

## Next engineering stages
1. Add NYONYA content model and editorial CMS roles.
2. Build regional entity schema with provenance, review state, timestamps, expiry and correction log.
3. Add Malaysia-specific approved newsroom sources and scheduled ingestion after rights and editorial review.
4. Build map layers and destination profiles from licensed/open sources.
5. Build radio/video publishing and media vault integrations.
6. Build NYONYA MEMORY document/PDF generation with explicit consent controls.
7. Add commercial directory and partner enquiry workflow.
8. Connect LUXIMMO Melaka through a clearly separated property module and authorised local operators.

## Reuse map across the existing TRAMPILLERA ecosystem

| Existing component | NYONYA role | Integration status |
|---|---|---|
| TOOGLE WEB / NEWS / SCIENCE / BUSINESS / MAPS | Embedded regional discovery adapters | Prototype adapters embedded; old public paths redirected; original source retained |
| JARVISER CORE and public AI route | Visitor/business Q&A and request routing | Same-origin API call wired; provider availability remains runtime-dependent |
| RIMA | Research, source comparison and dossier workflows | Candidate internal service; not represented as live from this page |
| OLAMAQ / local model runtime | Optional local inference and compute | Conditional; no claim of an active local model endpoint |
| DIL newsroom API | Verified/published editorial distribution | Read-only endpoint wired; Malaysian coverage depends on approved source configuration and published records |
| LUXIMMO MELAKA | Property discovery and market intelligence | Existing workspace linked from NYONYA; operator/licensing boundaries remain |
| AQUARELLE Studio / WebCodePath | Future video production, programme archive and TV workflows | Reuse candidates; separate integration and media-rights review required |
| Media Vault / object storage | Rights-aware image, audio, video and PDF assets | Platform capability candidate; NYONYA-specific storage lifecycle not yet wired |
| TRAMPILLERA Ministry / audit registry | Operational oversight, change log and approval tracking | Governance integration candidate; public page is read-only and does not expose control surfaces |
| Time Authority / event timers | Publication timestamps, editorial schedules and audit chronology | Reuse candidate; NYONYA editorial calendar not yet connected |

The page intentionally exposes only public-facing NYONYA functions. Internal technology brands remain implementation components unless there is a specific reason to disclose them to a local operator or partner.
