-- LUXIMMO open-data source expansion: Luxembourg official geospatial reference.
-- Additive only. No property/listing records are fabricated by this migration.
INSERT INTO luximmo_source_registry
 (source_key,display_name,source_type,access_model,endpoint,documentation_url,status,rights_status,refresh_interval_hours,metadata)
VALUES
 ('luxembourg-geobase-addresses','Luxembourg BD-L-GeoBase — georeferenced addresses','GEOSPATIAL','OPEN',
  'https://download.data.public.lu/resources/bd-l-geobase/20260102-105004/addresses-20260102.zip',
  'https://data.public.lu/en/datasets/bd-l-geobase/',
  'AVAILABLE','APPROVED',720,
  '{"country_code":"LU","format":"GeoPackage archive","license":"CC0","theme":"addresses","producer":"Administration du Cadastre et de la Topographie","coordinate_reference_system":"EPSG:2169","resource_updated":"2026-01-02","purpose":"address and location reference only; not a property listing feed"}'::jsonb),
 ('luxembourg-geobase-buildings','Luxembourg BD-L-GeoBase — building footprints','GEOSPATIAL','OPEN',
  'https://download.data.public.lu/resources/bd-l-geobase/20260102-105350/buildings-20260102.zip',
  'https://data.public.lu/en/datasets/bd-l-geobase/',
  'AVAILABLE','APPROVED',720,
  '{"country_code":"LU","format":"GeoPackage archive","license":"CC0","theme":"buildings","producer":"Administration du Cadastre et de la Topographie","coordinate_reference_system":"EPSG:2169","resource_updated":"2026-01-02","purpose":"building footprint reference only; no ownership, price or listing data"}'::jsonb),
 ('luxembourg-cadastral-parcels','Luxembourg BD-L-GeoBase — cadastral parcels','REGISTRY','OPEN',
  'https://download.data.public.lu/resources/bd-l-geobase/20260102-105554/cadastralparcels-20260102.zip',
  'https://data.public.lu/en/datasets/bd-l-geobase/',
  'AVAILABLE','APPROVED',720,
  '{"country_code":"LU","format":"GeoPackage archive","license":"CC0","theme":"cadastral_parcels","producer":"Administration du Cadastre et de la Topographie","coordinate_reference_system":"EPSG:2169","resource_updated":"2026-01-02","purpose":"parcel geometry/reference; does not establish ownership or market value"}'::jsonb),
 ('serbia-rgz-e-cadastre','Serbia RGZ e-Cadastre public access','REGISTRY','MANUAL',
  'https://www.rgz.gov.rs/public-access',
  'https://www.rgz.gov.rs/public-access',
  'DISCOVERED','RESTRICTED',8760,
  '{"country_code":"RS","access":"interactive public search by cadastral parcel or address","personal_data":"restricted; do not bulk collect rights-holder identities","purpose":"manual verification only until RGZ terms and a lawful API/data agreement are established"}'::jsonb),
 ('serbia-rgz-property-price-register','Serbia RGZ Real Estate Price Register data request','MARKET_STATISTICS','MANUAL',
  'https://www.rgz.gov.rs/data-from-the-real-estate-price-register',
  'https://www.rgz.gov.rs/data-from-the-real-estate-price-register',
  'DISCOVERED','RESTRICTED',8760,
  '{"country_code":"RS","access":"formal data request / personal account / fee-based reports","purpose":"transaction-market evidence subject to RGZ terms; no automated access or redistribution assumed"}'::jsonb)
ON CONFLICT (source_key) DO UPDATE SET
 display_name=EXCLUDED.display_name,
 endpoint=EXCLUDED.endpoint,
 documentation_url=EXCLUDED.documentation_url,
 metadata=EXCLUDED.metadata,
 updated_at=NOW();
