# LUXIMMO Source Registry

| Connector key | Purpose | Access | Initial state | Credentials / approval |
|---|---|---|---|---|
| eurostat-prc-hpi-q | Eurostat quarterly official house price index | Open API | Available; production connection must be tested | No key expected |
| osm-overpass-context | Schools, health facilities and public transport context | Open API / ODbL | Available; production connection must be tested | Attribution, ODbL, caching and service usage policy |
| fred-macro | FRED economic time series | API key | Discovered | FRED_API_KEY in Render |
| licensed-listing-feeds | Agency / MLS / IDX / portal inventory | Partner / licensed | Discovered | Signed rights agreement, provider docs, test feed and credentials |
| property-media-providers | Photo/video/3D media | Partner / licensed | Discovered | Account, API credentials, storage and rights policy |

Candidate listing providers include Realtor.com, Zillow, Rightmove, Idealista, Immobiliare.it, Bayut and Property Finder. Their inclusion does not imply an open API or commercial access. No scraping or access-control bypass is implemented.

## Connector onboarding
1. Verify official provider documentation and current commercial terms.
2. Record permitted fields, territories, rate limits, retention, attribution and redistribution rights.
3. Obtain sandbox access and representative fixtures.
4. Add a dedicated adapter with bounded requests, retries, pagination and source IDs.
5. Test mapping, deduplication, rights and stale-data handling.
6. Configure secrets in Render, never in Git.
7. Run a controlled sync and inspect records before enabling downstream use.
