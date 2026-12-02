# Shared Newsroom Feed Intake & Balkan Local-First Editions v0.1

## Architecture
Classic Portal is the single intake and storage layer. RSS/Atom metadata is collected by `app/scripts/collect-newsroom-feeds.mjs` and sent to authenticated internal endpoints on the Classic Portal service. The service starts the collector at startup and retries every 30 minutes while its Render web process is awake.

The worker reads only sources with `monitor_enabled=true`. Monitoring is separate from editorial rights approval:
- `monitor_enabled`: may be fetched into private editorial intake.
- `rights_status=APPROVED` and `enabled=true`: required for public distribution.
- Every feed-created item starts as `UNVERIFIED` / `DRAFT`.
- No feed item is auto-verified or auto-published.

## Data model
Source and item metadata include country code, region label and original language. Items also carry an audience mode:
- `LOCAL_IMPACT`: country-specific reporting for residents.
- `REGIONAL_CONTEXT`: multi-country Western Balkans coverage.
- `INTERNATIONAL_CONTEXT`: international reporting.

The public API accepts optional `country`, `region`, `language` and `category` filters. Public results still require verified + published item state and an enabled source with approved rights.

## Balkan editorial approach
Local editions lead with practical consequences for people in the affected place: employment, household costs, energy, transport, schools, healthcare, municipal decisions, public services, environment and safety. Wider geopolitical or international context follows the local explanation rather than replacing it.

Original source language is preserved and labelled. A language selector filters source language; it does not imply that article text has been translated. `local_relevance` is an editor-written field and is intentionally left empty during automatic intake.

## Initial monitored sources
The migration adds/updates N1 Serbia, Balkan Insight, Klix.ba and HRT Vijesti. Existing international newsroom sources also become monitorable. Feed endpoints are candidates until operational checks confirm their responses. A failed feed is logged and does not block other sources.

## Operational limitation
The main Render service is on a free web-service plan and may sleep. The in-process 30-minute worker is best-effort: it runs at startup and while the process remains awake. It is not a guaranteed always-on scheduler. No additional paid Render cron service is provisioned.

## Non-goals
No full-article scraping, no copying of full publisher content, no inferred verification, no synthetic headlines, no rights approval by migration, no automatic translation, and no autonomous editorial decisions.
