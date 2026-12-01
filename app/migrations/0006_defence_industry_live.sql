CREATE TABLE IF NOT EXISTS dil_calendar_events (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL CHECK (length(title) BETWEEN 2 AND 180),
  description TEXT NOT NULL DEFAULT '',
  event_type TEXT NOT NULL DEFAULT 'PROGRAMME',
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  stream_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','PUBLISHED','CANCELLED')),
  created_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ends_at IS NULL OR ends_at >= starts_at)
);
CREATE INDEX IF NOT EXISTS dil_calendar_public_idx ON dil_calendar_events(status, starts_at);
CREATE TABLE IF NOT EXISTS dil_news_items (
  id BIGSERIAL PRIMARY KEY,
  headline TEXT NOT NULL CHECK (length(headline) BETWEEN 5 AND 300),
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  article_url TEXT NOT NULL UNIQUE,
  source_published_at TIMESTAMPTZ,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED' CHECK (verification_status IN ('UNVERIFIED','VERIFIED','DISPUTED')),
  editorial_status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (editorial_status IN ('DRAFT','REVIEW','APPROVED','PUBLISHED','REJECTED')),
  evidence_notes TEXT NOT NULL DEFAULT '',
  reviewer TEXT NOT NULL DEFAULT '',
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS dil_news_queue_idx ON dil_news_items(editorial_status, verification_status, created_at DESC);
CREATE TABLE IF NOT EXISTS dil_visitors (
  visitor_hash TEXT NOT NULL,
  visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  first_campaign TEXT NOT NULL DEFAULT '',
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY(visitor_hash, visit_date)
);
CREATE TABLE IF NOT EXISTS dil_pageviews (
  id BIGSERIAL PRIMARY KEY,
  visitor_hash TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '/',
  source TEXT NOT NULL DEFAULT '',
  campaign TEXT NOT NULL DEFAULT '',
  referrer_host TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS dil_pageviews_created_idx ON dil_pageviews(created_at DESC);
CREATE INDEX IF NOT EXISTS dil_pageviews_path_idx ON dil_pageviews(path, created_at DESC);
