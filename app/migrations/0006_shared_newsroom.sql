-- TRAMPILLERA shared newsroom: source rights, intake, verification and human publication.
CREATE TABLE IF NOT EXISTS news_sources (
  id BIGSERIAL PRIMARY KEY,
  source_key TEXT NOT NULL UNIQUE CHECK (source_key ~ '^[a-z0-9][a-z0-9._-]{1,79}$'),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 160),
  publisher_url TEXT NOT NULL,
  feed_url TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'RSS' CHECK (source_type IN ('RSS','ATOM','API','MANUAL')),
  enabled BOOLEAN NOT NULL DEFAULT FALSE,
  rights_status TEXT NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (rights_status IN ('PENDING_REVIEW','APPROVED','REJECTED')),
  attribution_required BOOLEAN NOT NULL DEFAULT TRUE,
  terms_url TEXT NOT NULL DEFAULT '',
  rights_notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (publisher_url ~ '^https://'),
  CHECK (feed_url ~ '^https://')
);
CREATE INDEX IF NOT EXISTS news_sources_eligibility_idx ON news_sources(enabled, rights_status);

CREATE TABLE IF NOT EXISTS news_items (
  id BIGSERIAL PRIMARY KEY,
  source_id BIGINT NOT NULL REFERENCES news_sources(id) ON DELETE RESTRICT,
  external_id TEXT,
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 500),
  summary TEXT NOT NULL DEFAULT '',
  original_url TEXT NOT NULL,
  published_at TIMESTAMPTZ,
  author TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'international',
  region_tags TEXT[] NOT NULL DEFAULT '{}',
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED' CHECK (verification_status IN ('UNVERIFIED','VERIFIED','DISPUTED')),
  publication_status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (publication_status IN ('DRAFT','PUBLISHED','ARCHIVED')),
  verification_notes TEXT NOT NULL DEFAULT '',
  verified_by TEXT NOT NULL DEFAULT '',
  verified_at TIMESTAMPTZ,
  published_by TEXT NOT NULL DEFAULT '',
  published_at_editorial TIMESTAMPTZ,
  source_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (original_url ~ '^https://'),
  CHECK (jsonb_typeof(source_snapshot) = 'object'),
  UNIQUE(source_id, external_id)
);
CREATE INDEX IF NOT EXISTS news_items_publication_idx
  ON news_items(publication_status, verification_status, published_at DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS news_items_category_idx
  ON news_items(category, published_at DESC);
CREATE INDEX IF NOT EXISTS news_items_region_idx ON news_items USING GIN(region_tags);

CREATE TABLE IF NOT EXISTS news_item_events (
  id BIGSERIAL PRIMARY KEY,
  news_item_id BIGINT NOT NULL REFERENCES news_items(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('INTAKED','VERIFICATION_CHANGED','PUBLICATION_CHANGED','CONTENT_UPDATED')),
  actor TEXT NOT NULL DEFAULT 'admin',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (jsonb_typeof(details) = 'object')
);
CREATE INDEX IF NOT EXISTS news_item_events_item_idx ON news_item_events(news_item_id, created_at DESC);

-- Seed the current Classic Portal publisher inventory as review-only.
-- No source is enabled and no feed is fetched by this migration.
INSERT INTO news_sources(source_key,name,publisher_url,feed_url,source_type,enabled,rights_status,attribution_required)
VALUES
 ('bbc-world','BBC · World','https://www.bbc.com/news','https://feeds.bbci.co.uk/news/world/rss.xml','RSS',FALSE,'PENDING_REVIEW',TRUE),
 ('bbc-tech','BBC · Technology','https://www.bbc.com/news/technology','https://feeds.bbci.co.uk/news/technology/rss.xml','RSS',FALSE,'PENDING_REVIEW',TRUE),
 ('bbc-business','BBC · Business','https://www.bbc.com/news/business','https://feeds.bbci.co.uk/news/business/rss.xml','RSS',FALSE,'PENDING_REVIEW',TRUE),
 ('guardian-world','The Guardian · World','https://www.theguardian.com/world','https://www.theguardian.com/world/rss','RSS',FALSE,'PENDING_REVIEW',TRUE),
 ('sky-news','Sky News','https://news.sky.com','https://feeds.skynews.com/feeds/rss/home.xml','RSS',FALSE,'PENDING_REVIEW',TRUE),
 ('science-daily','ScienceDaily','https://www.sciencedaily.com','https://www.sciencedaily.com/rss/top/science.xml','RSS',FALSE,'PENDING_REVIEW',TRUE),
 ('n1-serbia','N1 Serbia','https://n1info.rs','https://n1info.rs/feed/','RSS',FALSE,'PENDING_REVIEW',TRUE),
 ('balkan-insight','Balkan Insight','https://balkaninsight.com','https://balkaninsight.com/feed/','RSS',FALSE,'PENDING_REVIEW',TRUE)
ON CONFLICT(source_key) DO NOTHING;
