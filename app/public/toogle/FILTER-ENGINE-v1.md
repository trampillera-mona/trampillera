# TOOGLE Filter Engine v1.0

Status: PROTOTYPE / LIVE TEST BUILD  
Scope: shared client-side filter interface for the autonomous TOOGLE WEB, NEWS, SCIENCE, BUSINESS and MAPS result pages.

## Architecture

The Filter Engine is a shared asset loaded by all five result routes:

- `/toogle/assets/filter-engine.js`
- `/toogle/search/`
- `/toogle/news/`
- `/toogle/science/`
- `/toogle/business/`
- `/toogle/maps/`

It provides one expandable filter panel and a category-aware schema. The existing landing page and its visual backdrop are not modified.

## v1.0 functions

- Source selection filters the cards returned by connected providers.
- Title A–Z sorting reorders the returned cards.
- Exact phrase, excluded terms, `site:` and `filetype:` are appended as query operators and passed to the existing provider requests.
- SCIENCE publication-year range filters records only when a result card contains a four-digit year in its metadata.
- Clear resets the filter controls and reruns the current query.
- Filter state is visible in the panel; provider-dependent fields are explicitly marked NOT CONNECTED.

## Provider support boundaries

Query operators are passed as query text. Individual APIs may interpret or ignore them; they are not guaranteed to behave like Google Search operators.

The current public-source prototype does not yet provide a shared provider contract for date, language, geographic region, usage rights, image dimensions, video quality, prices, business registration fields, opening hours, or map radius. These filters are catalogued for future category adapters but are not represented as operational.

No crawler, proprietary web index, private connector, database, paid API, or new Render service is introduced by this release.

## Extensible category catalog

The shared asset defines filter templates for future modules:

- IMAGES: dimensions, aspect ratio, color, type, date, rights, format, visual similarity.
- VIDEO: duration, resolution, aspect ratio, subtitles, audio language, date, source, license.
- AUDIO: format, duration, language, recording type, quality, source.
- SHOPPING: price, brand, seller, condition, availability, delivery, rating, product attributes.
- BOOKS: author, ISBN, publisher, year, language, format, access, genre.
- FORUMS: platform, topic, language, dates, activity, reply count, solved status.
- JOBS: location, profession, salary, work type, experience, company, remote option.
- TRAVEL: destination, dates, guests, transport, budget, accommodation, accessibility.
- FINANCE: instrument, market, exchange, currency, time range, asset type.
- PATENTS: jurisdiction, legal status, inventor, assignee, filing/publication dates, CPC/IPC.
- DATASETS: format, license, size, update date, research domain, variables.
- GOVERNMENT: jurisdiction, agency, document type, publication date, status, region.

A catalog entry is a design contract only. It becomes operational after a provider adapter supplies the required metadata and filtering semantics.

## Verification checklist

- [ ] All five result pages load the shared asset.
- [ ] Filter panel expands and collapses on desktop and mobile.
- [ ] Source selection hides cards from other sources.
- [ ] Title sorting reorders cards without a MutationObserver loop.
- [ ] SCIENCE year filtering only matches records with year metadata.
- [ ] Query operators are visible and passed to the existing search form.
- [ ] Clear resets controls and runs the base query.
- [ ] Unsupported filters remain visibly unavailable.

## Doctrine

NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.  
UNVERIFIED ≠ FALSE.  
JARVISER DOES NOT REPLACE HUMAN JUDGMENT.
