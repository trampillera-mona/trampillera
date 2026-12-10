CREATE TABLE IF NOT EXISTS dil_calendar_events (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 180),
  description TEXT NOT NULL DEFAULT '',
  event_type TEXT NOT NULL DEFAULT 'EDITORIAL' CHECK (event_type IN ('EDITORIAL','INDUSTRY','MONITORING','REMINDER')),
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','PUBLISHED','CANCELLED')),
  starts_at TIMESTAMPTZ NOT NULL,
  ends_at TIMESTAMPTZ,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  location TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT 'admin',
  updated_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (ends_at IS NULL OR ends_at >= starts_at)
);
CREATE INDEX IF NOT EXISTS dil_calendar_events_public_idx
  ON dil_calendar_events(starts_at ASC) WHERE status='PUBLISHED';
CREATE INDEX IF NOT EXISTS dil_calendar_events_status_idx
  ON dil_calendar_events(status, starts_at DESC);
