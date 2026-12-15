-- Register and preserve a verified snapshot from the official RGZ Q3 2026 apartment price index report.
-- The report is public, but its reuse licence is not stated here: keep rights UNREVIEWED.
-- These are market statistics, not property listings or transaction-level records.
INSERT INTO luximmo_source_registry
 (source_key,display_name,source_type,access_model,endpoint,documentation_url,status,rights_status,refresh_interval_hours,metadata)
VALUES
 ('serbia-rgz-quarterly-house-price-index','Serbia RGZ — Quarterly House Price Index and Market Report','MARKET_STATISTICS','MANUAL',
  'https://www.rgz.gov.rs/content/docs/000/000/007/%D0%A0%D0%93%D0%97%20-%20%D0%98%D0%BD%D0%B4%D0%B5%D0%BA%D1%81%20%D1%86%D0%B5%D0%BD%D0%B0%20%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%B0%20T3%202026.pdf',
  'https://www.rgz.gov.rs/reports-on-the-state-of-the-real-estate-market',
  'AVAILABLE','UNREVIEWED',720,
  '{"country_code":"RS","report_period":"2026-Q3","publication_month":"2026-11","producer":"Republic Geodetic Authority of Serbia (RGZ)","methodology":"Quarterly apartment price index based on a mass valuation model using transaction and authoritative property characteristics; base 2019-Q1=100","data_status":"PRELIMINARY","reuse_rights":"Not stated in the report metadata; keep out of public market API until reuse rights are reviewed","ingestion_mode":"MANUAL_VERIFIED_REPORT_SNAPSHOT"}'::jsonb)
ON CONFLICT (source_key) DO UPDATE SET
 display_name=EXCLUDED.display_name,
 endpoint=EXCLUDED.endpoint,
 documentation_url=EXCLUDED.documentation_url,
 metadata=EXCLUDED.metadata,
 updated_at=NOW();

-- Exact figures transcribed from the report narrative (PDF pages 3–7); no chart-estimated values are seeded.
WITH src AS (
 SELECT id FROM luximmo_source_registry WHERE source_key='serbia-rgz-quarterly-house-price-index'
), data(indicator_key,geo_code,geo_name,period,value,unit,methodology,flags,dimensions) AS (
 VALUES
 ('RGZ_APARTMENT_PRICE_INDEX','RS','Serbia','2026-Q3',203.96,'index (2019-Q1=100)','RGZ quarterly apartment price index; mass valuation model.','PRELIMINARY', '{"series":"total","base_period":"2019-Q1=100"}'::jsonb),
 ('RGZ_APARTMENT_PRICE_INDEX_QOQ_CHANGE','RS','Serbia','2026-Q3',1.13,'%','Quarter-on-quarter change in the RGZ apartment price index.','PRELIMINARY','{"series":"total","change_basis":"quarter_on_quarter"}'::jsonb),
 ('RGZ_APARTMENT_PRICE_INDEX_YOY_CHANGE','RS','Serbia','2026-Q3',4.83,'%','Year-on-year change in apartment prices reported by RGZ.','PRELIMINARY','{"series":"total","change_basis":"year_on_year"}'::jsonb),
 ('RGZ_APARTMENT_PRICE_INDEX_YOY_CHANGE','RS','Serbia','2026-Q3',3.55,'%','Year-on-year change in apartment prices reported by RGZ.','PRELIMINARY','{"series":"newly_built","change_basis":"year_on_year"}'::jsonb),
 ('RGZ_APARTMENT_PRICE_INDEX_YOY_CHANGE','RS','Serbia','2026-Q3',5.49,'%','Year-on-year change in apartment prices reported by RGZ.','PRELIMINARY','{"series":"existing","change_basis":"year_on_year"}'::jsonb),
 ('RGZ_REGIONAL_APARTMENT_PRICE_INDEX','RS-BG','Belgrade Region','2026-Q3',215.68,'index (2019-Q1=100)','RGZ regional apartment price index.','PRELIMINARY','{"series":"total","base_period":"2019-Q1=100"}'::jsonb),
 ('RGZ_REGIONAL_APARTMENT_PRICE_INDEX','RS-VO','Vojvodina','2026-Q3',212.92,'index (2019-Q1=100)','RGZ regional apartment price index.','PRELIMINARY','{"series":"total","base_period":"2019-Q1=100"}'::jsonb),
 ('RGZ_REGIONAL_APARTMENT_PRICE_INDEX_YOY_CHANGE','RS-JIS','Southern and Eastern Serbia','2026-Q3',5.63,'%','Year-on-year change in RGZ regional apartment price index.','PRELIMINARY','{"series":"total","change_basis":"year_on_year"}'::jsonb),
 ('RGZ_REGIONAL_APARTMENT_PRICE_INDEX_YOY_CHANGE','RS-BG','Belgrade Region','2026-Q3',5.04,'%','Year-on-year change in RGZ regional apartment price index.','PRELIMINARY','{"series":"total","change_basis":"year_on_year"}'::jsonb),
 ('RGZ_REGIONAL_APARTMENT_PRICE_INDEX_YOY_CHANGE','RS-VO','Vojvodina','2026-Q3',4.54,'%','Year-on-year change in RGZ regional apartment price index.','PRELIMINARY','{"series":"total","change_basis":"year_on_year"}'::jsonb),
 ('RGZ_REGIONAL_APARTMENT_PRICE_INDEX_YOY_CHANGE','RS-SZR','Sumadija and Western Serbia','2026-Q3',4.26,'%','Year-on-year change in RGZ regional apartment price index.','PRELIMINARY','{"series":"total","change_basis":"year_on_year"}'::jsonb),
 ('RGZ_APARTMENT_TURNOVER_VALUE','RS','Serbia','2026-Q3',1.3,'EUR billion','Total value of apartment transactions reported by RGZ.','REPORTED', '{"unit_scale":"billion_eur"}'::jsonb),
 ('RGZ_APARTMENT_TURNOVER_VALUE_YOY_CHANGE','RS','Serbia','2026-Q3',18.2,'%','Year-on-year change in apartment transaction value reported by RGZ.','REPORTED','{"change_basis":"year_on_year"}'::jsonb),
 ('RGZ_APARTMENT_SALES_COUNT','RS','Serbia','2026-Q3',12137,'transactions','Number of apartment purchase/sale transactions reported by RGZ.','REPORTED','{"measure":"apartment_transactions"}'::jsonb),
 ('RGZ_APARTMENT_SALES_COUNT_YOY_CHANGE','RS','Serbia','2026-Q3',3.2,'%','Year-on-year change in apartment transaction count reported by RGZ.','REPORTED','{"change_basis":"year_on_year"}'::jsonb),
 ('RGZ_CREDIT_FINANCED_APARTMENT_SHARE','RS','Serbia','2026-Q3',35.7,'%','Share of apartment transactions financed by credit.','REPORTED','{"measure":"credit_financed_share"}'::jsonb)
)
INSERT INTO luximmo_market_observations
 (source_id,indicator_key,geography_code,geography_name,period,value,unit,price_basis,methodology,observation_flags,dimensions)
SELECT src.id,data.indicator_key,data.geo_code,data.geo_name,data.period,data.value,data.unit,CASE WHEN data.indicator_key='RGZ_APARTMENT_TURNOVER_VALUE' THEN 'TRANSACTION' WHEN data.indicator_key='RGZ_APARTMENT_SALES_COUNT' THEN 'NOT_APPLICABLE' ELSE 'INDEX' END,data.methodology,data.flags,
       data.dimensions || jsonb_build_object('source_report','RGZ Q3 2026 Apartment Price Index','source_url','https://www.rgz.gov.rs/content/docs/000/000/007/%D0%A0%D0%93%D0%97%20-%20%D0%98%D0%BD%D0%B4%D0%B5%D0%BA%D1%81%20%D1%86%D0%B5%D0%BD%D0%B0%20%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%B0%20T3%202026.pdf','rights_review','PENDING')
FROM src CROSS JOIN data
ON CONFLICT (source_id,indicator_key,geography_code,period,dimensions) DO UPDATE SET
 value=EXCLUDED.value,
 unit=EXCLUDED.unit,
 methodology=EXCLUDED.methodology,
 observation_flags=EXCLUDED.observation_flags,
 retrieved_at=NOW();

-- Record this one-time import without claiming an automated RGZ API connection.
INSERT INTO luximmo_sync_runs(source_id,run_type,status,records_seen,records_written,finished_at)
SELECT id,'RGZ_REPORT_SNAPSHOT','SUCCEEDED',16,16,NOW()
FROM luximmo_source_registry
WHERE source_key='serbia-rgz-quarterly-house-price-index'
AND NOT EXISTS (
 SELECT 1 FROM luximmo_sync_runs r
 WHERE r.source_id=luximmo_source_registry.id AND r.run_type='RGZ_REPORT_SNAPSHOT'
);
