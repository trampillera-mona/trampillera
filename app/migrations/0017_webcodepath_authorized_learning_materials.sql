-- Authorized source material and durable worker lease state for WEBCodePath.
ALTER TABLE webcodepath_learning_tasks
  ADD COLUMN IF NOT EXISTS locked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_error TEXT;

CREATE TABLE IF NOT EXISTS webcodepath_learning_materials (
  material_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL UNIQUE REFERENCES webcodepath_learning_tasks(task_id) ON DELETE CASCADE,
  material_text TEXT NOT NULL CHECK (length(material_text) BETWEEN 100 AND 50000),
  rights_basis TEXT NOT NULL CHECK (rights_basis IN ('USER_OWNED','CREATOR_PROVIDED','OPEN_LICENSE','PLATFORM_AUTHORIZED')),
  rights_attestation TEXT NOT NULL CHECK (length(rights_attestation) BETWEEN 20 AND 2000),
  source_url TEXT NOT NULL,
  content_sha256 TEXT NOT NULL CHECK (content_sha256 ~ '^[a-f0-9]{64}$'),
  submitted_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS webcodepath_learning_materials_created_idx
  ON webcodepath_learning_materials(created_at DESC);

CREATE TABLE IF NOT EXISTS webcodepath_worker_heartbeats (
  worker_key TEXT PRIMARY KEY,
  state TEXT NOT NULL CHECK (state IN ('RUNNING','STOPPED','ERROR')),
  provider TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT '',
  last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
