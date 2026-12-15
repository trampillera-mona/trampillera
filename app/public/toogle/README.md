# TOOGLE SEARCH ENGINE — v0.2

TRAMPILLERA ecosystem search gateway prototype.

## Included
- Responsive TOOGLE landing page served at `/toogle/`.
- Five specialist entry points: TOOGLE AI, NEWS, SCIENCE, BUSINESS and MAPS.
- Query handoff from the TRAMPILLERA cinematic intro to the standalone TOOGLE page.
- Federated provider launch links for Google Search, Bing, Brave Search, DuckDuckGo, Google News, Google Scholar and Google Maps.
- Query is preserved in the TOOGLE URL and restored on page load.
- Existing embedded visual artwork retained; no missing binary asset dependency.

## Verified behavior
The TRAMPILLERA intro search form transfers the entered query to `/toogle/?q=...`. TOOGLE displays provider-specific links that open live external search pages in new tabs while keeping TOOGLE open.

This is a **provider handoff gateway**, not yet a server-side metasearch engine: it does not fetch, merge, rank or independently verify provider results.

## Not yet connected
- TOOGLE AI to JARVISER orchestration.
- Authenticated internal TRAMPILLERA search and private repositories.
- Server-side Google/Bing APIs or other provider APIs.
- Own web crawler, index, ranking engine or aggregated result store.
- Production voice recognition, visual recognition, authentication and full 12-language translations.

Provider API integration requires approved access credentials and connector configuration. Internal search must use the relevant TRAMPILLERA access controls. No credentials are embedded in browser code.

## Deployment boundary
This page is static content in the existing TRAMPILLERA Express public directory. The separate Render service creation attempt was rejected because the current Hobby workspace has reached its 25-service limit. No existing service was removed, suspended or reconfigured to make room. The page therefore remains in the existing TRAMPILLERA service until a separate service slot is available.

No database schema, environment variables, unrelated services or existing application modules were changed.
