CREATE TABLE IF NOT EXISTS magolamaq_projects (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  format TEXT NOT NULL DEFAULT 'Feature Film' CHECK (char_length(format) BETWEEN 1 AND 80),
  status TEXT NOT NULL DEFAULT 'DEVELOPMENT'
    CHECK (status IN ('DEVELOPMENT','PRE_PRODUCTION','PRODUCTION','POST_PRODUCTION','DELIVERY','ARCHIVED')),
  production_data JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(production_data) = 'object'),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  created_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS magolamaq_projects_updated_idx
  ON magolamaq_projects(updated_at DESC);
