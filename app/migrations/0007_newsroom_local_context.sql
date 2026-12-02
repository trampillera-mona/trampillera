-- Regional metadata and local-first editorial framing for the shared newsroom.
ALTER TABLE news_sources
  ADD COLUMN IF NOT EXISTS country_code TEXT NOT NULL DEFAULT 'INT',
  ADD COLUMN IF NOT EXISTS region_name TEXT NOT NULL DEFAULT 'International',
  ADD COLUMN IF NOT EXISTS language_code TEXT NOT NULL DEFAULT 'en',
  ADD COLUMN IF NOT EXISTS monitor_enabled BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE news_items
  ADD COLUMN IF NOT EXISTS country_code TEXT NOT NULL DEFAULT 'INT',
  ADD COLUMN IF NOT EXISTS region_name TEXT NOT NULL DEFAULT 'International',
  ADD COLUMN IF NOT EXISTS language_code TEXT NOT NULL DEFAULT 'und',
  ADD COLUMN IF NOT EXISTS audience_mode TEXT NOT NULL DEFAULT 'INTERNATIONAL_CONTEXT'
    CHECK (audience_mode IN ('LOCAL_IMPACT','REGIONAL_CONTEXT','INTERNATIONAL_CONTEXT')),
  ADD COLUMN IF NOT EXISTS local_relevance TEXT NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS news_sources_monitor_idx ON news_sources(monitor_enabled, country_code);
CREATE INDEX IF NOT EXISTS news_items_country_language_idx ON news_items(country_code, language_code, published_at DESC);

-- Candidate monitoring is separate from rights approval and publication eligibility.
-- Feeds may be collected into the private UNVERIFIED/DRAFT intake queue only.
INSERT INTO news_sources(source_key,name,publisher_url,feed_url,source_type,enabled,rights_status,attribution_required,country_code,region_name,language_code,monitor_enabled)
VALUES
 ('n1-serbia','N1 Serbia','https://n1info.rs','https://n1info.rs/feed/','RSS',FALSE,'PENDING_REVIEW',TRUE,'RS','Serbia','sr-Latn',TRUE),
 ('balkan-insight','Balkan Insight','https://balkaninsight.com','https://balkaninsight.com/feed/','RSS',FALSE,'PENDING_REVIEW',TRUE,'WB','Western Balkans','en',TRUE),
 ('klix-bih','Klix.ba','https://www.klix.ba','https://www.klix.ba/rss','RSS',FALSE,'PENDING_REVIEW',TRUE,'BA','Bosnia and Herzegovina','bs',TRUE),
 ('hrt-croatia','HRT Vijesti','https://www.hrt.hr','https://www.hrt.hr/rss/vijesti','RSS',FALSE,'PENDING_REVIEW',TRUE,'HR','Croatia','hr',TRUE)
ON CONFLICT(source_key) DO UPDATE SET
  country_code=EXCLUDED.country_code,region_name=EXCLUDED.region_name,
  language_code=EXCLUDED.language_code,monitor_enabled=TRUE,updated_at=NOW();
