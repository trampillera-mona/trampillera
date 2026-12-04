-- LUXIMMO property-data foundation. Additive only; no PostGIS extension or existing-table rewrites.
CREATE TABLE IF NOT EXISTS luximmo_source_registry (
 id BIGSERIAL PRIMARY KEY, source_key TEXT NOT NULL UNIQUE, display_name TEXT NOT NULL,
 source_type TEXT NOT NULL CHECK (source_type IN ('LISTING_FEED','MARKET_STATISTICS','GEOSPATIAL','MEDIA','REGISTRY','MACRO')),
 access_model TEXT NOT NULL CHECK (access_model IN ('OPEN','PARTNER','LICENSED','MANUAL')),
 endpoint TEXT NOT NULL DEFAULT '', documentation_url TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'DISCOVERED' CHECK (status IN ('DISCOVERED','AVAILABLE','CONFIGURED','CONNECTED','DEGRADED','DISABLED')),
 rights_status TEXT NOT NULL DEFAULT 'UNREVIEWED' CHECK (rights_status IN ('UNREVIEWED','APPROVED','RESTRICTED','DENIED')),
 refresh_interval_hours INTEGER NOT NULL DEFAULT 24 CHECK (refresh_interval_hours BETWEEN 1 AND 8760),
 last_success_at TIMESTAMPTZ, last_attempt_at TIMESTAMPTZ, last_error TEXT NOT NULL DEFAULT '',
 metadata JSONB NOT NULL DEFAULT '{}'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS luximmo_properties (
 id BIGSERIAL PRIMARY KEY, public_id UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(), tenant_key TEXT NOT NULL DEFAULT 'platform',
 source_id BIGINT REFERENCES luximmo_source_registry(id) ON DELETE SET NULL, source_record_id TEXT NOT NULL DEFAULT '', source_url TEXT NOT NULL DEFAULT '',
 title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', property_type TEXT NOT NULL DEFAULT 'UNKNOWN',
 transaction_type TEXT NOT NULL DEFAULT 'UNKNOWN' CHECK (transaction_type IN ('SALE','RENT','LEASE','UNKNOWN')),
 country_code CHAR(2), country_name TEXT NOT NULL DEFAULT '', region TEXT NOT NULL DEFAULT '', locality TEXT NOT NULL DEFAULT '',
 address_display TEXT NOT NULL DEFAULT '', latitude DOUBLE PRECISION, longitude DOUBLE PRECISION,
 location_precision TEXT NOT NULL DEFAULT 'UNKNOWN' CHECK (location_precision IN ('EXACT','ROOFTOP','STREET','LOCALITY','APPROXIMATE','HIDDEN','UNKNOWN')),
 asking_price NUMERIC(18,2), currency CHAR(3), area_sqm NUMERIC(14,3), bedrooms SMALLINT, bathrooms NUMERIC(5,2),
 attributes JSONB NOT NULL DEFAULT '{}'::jsonb,
 verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED' CHECK (verification_status IN ('UNVERIFIED','SOURCE_CONFIRMED','DOCUMENT_REVIEWED','INDEPENDENTLY_VERIFIED','REJECTED')),
 publication_status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (publication_status IN ('DRAFT','IN_REVIEW','PUBLISHED','PAUSED','EXPIRED','REJECTED')),
 rights_status TEXT NOT NULL DEFAULT 'UNCONFIRMED' CHECK (rights_status IN ('UNCONFIRMED','APPROVED','RESTRICTED','DENIED')),
 first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), source_updated_at TIMESTAMPTZ,
 published_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE (tenant_key, source_id, source_record_id),
 CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90), CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
 CHECK ((latitude IS NULL) = (longitude IS NULL))
);
CREATE INDEX IF NOT EXISTS luximmo_properties_publication_idx ON luximmo_properties(publication_status,country_code,updated_at DESC);
CREATE INDEX IF NOT EXISTS luximmo_properties_geo_idx ON luximmo_properties(latitude,longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
CREATE INDEX IF NOT EXISTS luximmo_properties_source_idx ON luximmo_properties(source_id,source_record_id);
CREATE INDEX IF NOT EXISTS luximmo_properties_price_idx ON luximmo_properties(currency,asking_price) WHERE asking_price IS NOT NULL;
CREATE TABLE IF NOT EXISTS luximmo_property_history (
 id BIGSERIAL PRIMARY KEY, property_id BIGINT NOT NULL REFERENCES luximmo_properties(id) ON DELETE CASCADE,
 event_type TEXT NOT NULL, before_state JSONB, after_state JSONB, actor TEXT NOT NULL DEFAULT 'system', note TEXT NOT NULL DEFAULT '',
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS luximmo_property_history_idx ON luximmo_property_history(property_id,created_at DESC);
CREATE TABLE IF NOT EXISTS luximmo_property_media (
 id BIGSERIAL PRIMARY KEY, property_id BIGINT NOT NULL REFERENCES luximmo_properties(id) ON DELETE CASCADE,
 media_type TEXT NOT NULL CHECK (media_type IN ('IMAGE','VIDEO','PANORAMA','TOUR_3D','FLOOR_PLAN','DOCUMENT','OTHER')),
 uri TEXT NOT NULL, source TEXT NOT NULL DEFAULT '', owner TEXT NOT NULL DEFAULT '', license TEXT NOT NULL DEFAULT '',
 date_acquired TIMESTAMPTZ, usage_rights TEXT NOT NULL DEFAULT 'UNCONFIRMED' CHECK (usage_rights IN ('UNCONFIRMED','APPROVED','RESTRICTED','DENIED')),
 metadata JSONB NOT NULL DEFAULT '{}'::jsonb, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS luximmo_property_media_property_idx ON luximmo_property_media(property_id,media_type);
CREATE TABLE IF NOT EXISTS luximmo_market_observations (
 id BIGSERIAL PRIMARY KEY, source_id BIGINT REFERENCES luximmo_source_registry(id) ON DELETE SET NULL,
 indicator_key TEXT NOT NULL, geography_code TEXT NOT NULL, geography_name TEXT NOT NULL DEFAULT '', period TEXT NOT NULL,
 value NUMERIC(24,8) NOT NULL, unit TEXT NOT NULL DEFAULT '', currency CHAR(3),
 price_basis TEXT NOT NULL DEFAULT 'NOT_APPLICABLE' CHECK (price_basis IN ('ASKING','TRANSACTION','RENT','INDEX','MACRO','NOT_APPLICABLE')),
 sample_size INTEGER, methodology TEXT NOT NULL DEFAULT '', observation_flags TEXT NOT NULL DEFAULT '',
 dimensions JSONB NOT NULL DEFAULT '{}'::jsonb, source_updated_at TIMESTAMPTZ, retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(source_id,indicator_key,geography_code,period,dimensions)
);
CREATE INDEX IF NOT EXISTS luximmo_market_geo_period_idx ON luximmo_market_observations(indicator_key,geography_code,period DESC);
CREATE TABLE IF NOT EXISTS luximmo_spatial_features (
 id BIGSERIAL PRIMARY KEY, source_id BIGINT REFERENCES luximmo_source_registry(id) ON DELETE SET NULL,
 feature_key TEXT NOT NULL, feature_type TEXT NOT NULL, geography_code TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '',
 latitude DOUBLE PRECISION, longitude DOUBLE PRECISION, properties JSONB NOT NULL DEFAULT '{}'::jsonb, geometry JSONB,
 retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(source_id,feature_key)
);
CREATE INDEX IF NOT EXISTS luximmo_spatial_geo_idx ON luximmo_spatial_features(latitude,longitude) WHERE latitude IS NOT NULL AND longitude IS NOT NULL;
CREATE TABLE IF NOT EXISTS luximmo_sync_runs (
 id BIGSERIAL PRIMARY KEY, source_id BIGINT REFERENCES luximmo_source_registry(id) ON DELETE SET NULL, run_type TEXT NOT NULL,
 status TEXT NOT NULL CHECK (status IN ('QUEUED','RUNNING','SUCCEEDED','PARTIAL','FAILED')),
 records_seen INTEGER NOT NULL DEFAULT 0, records_written INTEGER NOT NULL DEFAULT 0, error_code TEXT NOT NULL DEFAULT '',
 error_message TEXT NOT NULL DEFAULT '', started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), finished_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS luximmo_sync_runs_source_idx ON luximmo_sync_runs(source_id,started_at DESC);
CREATE TABLE IF NOT EXISTS luximmo_role_permissions (
 role_key TEXT NOT NULL, permission_key TEXT NOT NULL, scope_key TEXT NOT NULL DEFAULT 'TENANT',
 PRIMARY KEY(role_key,permission_key,scope_key)
);
CREATE TABLE IF NOT EXISTS luximmo_user_role_assignments (
 id BIGSERIAL PRIMARY KEY, principal_type TEXT NOT NULL CHECK (principal_type IN ('ADMIN','EMPLOYEE','CUSTOMER','AGENCY_USER','SYSTEM')),
 principal_id TEXT NOT NULL, tenant_key TEXT NOT NULL DEFAULT 'platform', role_key TEXT NOT NULL,
 granted_by TEXT NOT NULL DEFAULT 'system', expires_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(principal_type,principal_id,tenant_key,role_key)
);
CREATE TABLE IF NOT EXISTS luximmo_orchestration_jobs (
 id BIGSERIAL PRIMARY KEY, job_key TEXT NOT NULL, source_id BIGINT REFERENCES luximmo_source_registry(id) ON DELETE CASCADE,
 schedule_expression TEXT NOT NULL DEFAULT 'manual', enabled BOOLEAN NOT NULL DEFAULT FALSE, next_run_at TIMESTAMPTZ,
 last_run_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 UNIQUE(job_key,source_id)
);
INSERT INTO luximmo_source_registry(source_key,display_name,source_type,access_model,endpoint,documentation_url,status,rights_status,metadata) VALUES
 ('eurostat-prc-hpi-q','Eurostat House Price Index — quarterly','MARKET_STATISTICS','OPEN','https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hpi_q','https://ec.europa.eu/eurostat/databrowser/view/prc_hpi_q/default/table?lang=en','AVAILABLE','APPROVED','{"dataset":"prc_hpi_q","measure":"house_price_index","price_basis":"INDEX","frequency":"quarterly"}'::jsonb),
 ('osm-overpass-context','OpenStreetMap Overpass — geographic context','GEOSPATIAL','OPEN','https://overpass-api.de/api/interpreter','https://wiki.openstreetmap.org/wiki/Overpass_API','AVAILABLE','APPROVED','{"purpose":"amenity and transport context only","attribution":"© OpenStreetMap contributors","license":"ODbL 1.0","not_property_inventory":true}'::jsonb),
 ('fred-macro','FRED economic time series','MACRO','OPEN','https://api.stlouisfed.org/fred/series/observations','https://fred.stlouisfed.org/docs/api/fred/','DISCOVERED','UNREVIEWED','{"requires_secret":"FRED_API_KEY"}'::jsonb),
 ('licensed-listing-feeds','Licensed property listing feeds','LISTING_FEED','PARTNER','','','DISCOVERED','UNREVIEWED','{"requires_contract":true,"automatic_crawling":false}'::jsonb),
 ('property-media-providers','Property media and 3D tour providers','MEDIA','PARTNER','','','DISCOVERED','UNREVIEWED','{"providers":["Matterport","Cloudinary","Mux"]}'::jsonb)
ON CONFLICT(source_key) DO NOTHING;
INSERT INTO luximmo_role_permissions(role_key,permission_key,scope_key) VALUES
 ('platform_admin','*','GLOBAL'),
 ('data_steward','source.read','TENANT'),('data_steward','source.configure','TENANT'),('data_steward','sync.run','TENANT'),('data_steward','property.read','TENANT'),('data_steward','property.review','TENANT'),('data_steward','media.review','TENANT'),('data_steward','market.read','TENANT'),('data_steward','audit.read','TENANT'),
 ('agency_manager','property.read','TENANT'),('agency_manager','property.create','TENANT'),('agency_manager','property.update','TENANT'),('agency_manager','property.submit_review','TENANT'),('agency_manager','media.create','TENANT'),('agency_manager','lead.read','TENANT'),('agency_manager','team.manage','TENANT'),
 ('agent','property.read','ASSIGNED'),('agent','property.create','ASSIGNED'),('agent','property.update','ASSIGNED'),('agent','media.create','ASSIGNED'),('agent','lead.read','ASSIGNED'),
 ('customer','property.read_published','PUBLIC'),('customer','search.save','SELF'),('customer','enquiry.create','SELF'),
 ('analyst','market.read','TENANT'),('analyst','spatial.read','TENANT'),('analyst','report.create','TENANT'),
 ('media_editor','media.read','TENANT'),('media_editor','media.create','TENANT'),('media_editor','media.review','TENANT'),
 ('jarviser_realtor','property.read_published','TENANT'),('jarviser_realtor','market.read','TENANT'),('jarviser_realtor','spatial.read','TENANT'),('jarviser_realtor','knowledge.read_approved','TENANT'),
 ('system_integrator','source.read','GLOBAL'),('system_integrator','sync.run','GLOBAL'),('system_integrator','orchestration.manage','GLOBAL')
ON CONFLICT DO NOTHING;
