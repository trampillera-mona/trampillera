# TOOGLE Search Lab — v0.3

A standalone additive test page at `/toogle/lab/`. It does not replace the existing TOOGLE landing page or modify the TRAMPILLERA home page.

## What this prototype does

- Google-like search-results layout with source title, destination URL, snippet, source label and available metadata.
- Federated browser-side requests to selected open datasets:
  - WEB: Wikipedia, OpenAlex and Wikidata.
  - NEWS: GDELT and Wikipedia.
  - SCIENCE: OpenAlex and Wikidata.
  - BUSINESS: Wikidata and OpenAlex.
  - MAPS: Wikidata plus OpenStreetMap provider handoff.
- External full-web provider links for Google, Bing, Brave Search, DuckDuckGo, Google News, Google Scholar and OpenStreetMap.
- TOOGLE Source Compass: transparent, rules-based query refinements and a source-verification checklist.

## Important boundaries

- This is a browser-side prototype. Requests go directly from the visitor's browser to public data APIs; they do not pass through the TRAMPILLERA Render server.
- The page does not crawl the whole web, maintain its own index, or claim Google-scale coverage.
- Search snippets and provider metadata are not independently verified by TOOGLE.
- Source/API availability, CORS policy, rate limits and coverage may vary. A failed source is shown as unavailable; it is not treated as evidence that no information exists.
- Source Compass is rules-based. It is not TOOGLE AI and does not claim to fact-check content.
- No API keys, credentials, private TRAMPILLERA data, database changes or environment variables are required.

## Deployment

Static file served by the existing Express public directory. Additive path only: `app/public/toogle/lab/index.html`.
