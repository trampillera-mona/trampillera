CREATE TABLE IF NOT EXISTS luximmo_agent_dossiers (
  id TEXT PRIMARY KEY CHECK (id ~ '^LXM-[A-Z0-9-]{6,64}$'),
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  created_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS luximmo_agent_dossiers_updated_idx
  ON luximmo_agent_dossiers(updated_at DESC);

CREATE TABLE IF NOT EXISTS luximmo_agent_dossier_history (
  id BIGSERIAL PRIMARY KEY,
  dossier_id TEXT NOT NULL REFERENCES luximmo_agent_dossiers(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('CREATED','UPDATED','DELETED')),
  snapshot JSONB NOT NULL CHECK (jsonb_typeof(snapshot) = 'object'),
  actor TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS luximmo_agent_dossier_history_dossier_idx
  ON luximmo_agent_dossier_history(dossier_id, created_at DESC);
