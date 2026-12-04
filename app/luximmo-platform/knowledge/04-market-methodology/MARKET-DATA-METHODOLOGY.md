---
document_id: luximmo-market-method-001
version: 1.0.0
owner: LUXIMMO Research
source: Internal methodology specification
rights_status: INTERNAL
status: APPROVED
tenant_scope: platform
reviewed_by: platform-owner
reviewed_at: 2026-12-04
---
# Market Data Methodology

## Mandatory distinctions
- Asking price: seller/advertiser expectation.
- Transaction price: completed sale recorded by an authorized source.
- Rent: asking rent or contracted rent; label which one.
- House price index: statistical change measure, not a price level.
- Modelled yield: a calculation from stated inputs, not a verified market yield.
- Macro indicator: context, not property-level evidence.

## Every observation must retain
Source, dataset or series, geography, period, value, unit, currency where applicable, retrieval timestamp, source update timestamp where available, methodology, flags, sample size where published and rights/access conditions.

## Display rules
1. Never combine asking and transaction prices in one average.
2. Never convert an index into a currency price without an independently supported baseline.
3. Do not show zero when the source has no observations; show "No data available".
4. Show the reporting period and freshness beside every chart.
5. Preserve provisional, estimated, break-in-series and confidentiality flags.
6. Currency conversion must retain original value/currency and identify FX source and date.
7. Avoid small-area conclusions from national or regional statistics.
