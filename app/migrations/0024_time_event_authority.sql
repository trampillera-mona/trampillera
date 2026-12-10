CREATE TABLE IF NOT EXISTS time_authority_events (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  source_app TEXT NOT NULL DEFAULT 'trampillera',
  task TEXT NOT NULL DEFAULT '',
  actor TEXT NOT NULL DEFAULT 'system',
  status TEXT NOT NULL DEFAULT 'INFO',
  result TEXT NOT NULL DEFAULT '',
  error TEXT NOT NULL DEFAULT '',
  evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS time_authority_events_occurred_idx
  ON time_authority_events(occurred_at DESC);
CREATE INDEX IF NOT EXISTS time_authority_events_type_idx
  ON time_authority_events(event_type, occurred_at DESC);

CREATE TABLE IF NOT EXISTS time_authority_timers (
  timer_key TEXT PRIMARY KEY,
  owner_app TEXT NOT NULL,
  interval_ms BIGINT NOT NULL CHECK (interval_ms > 0),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','DISABLED','DEGRADED')),
  last_started_at TIMESTAMPTZ,
  last_completed_at TIMESTAMPTZ,
  last_result JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS time_authority_heartbeats (
  app_key TEXT PRIMARY KEY,
  instance_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ONLINE' CHECK (status IN ('ONLINE','DEGRADED','OFFLINE')),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  details JSONB NOT NULL DEFAULT '{}'::jsonb
);
