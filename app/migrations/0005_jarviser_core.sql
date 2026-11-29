-- JARVISER Core v0.2: durable task ledger foundation.
-- Execution remains disabled until a separately reviewed worker is implemented.
CREATE TABLE IF NOT EXISTS jarviser_agents (
  agent_key TEXT PRIMARY KEY CHECK (agent_key ~ '^[a-z0-9][a-z0-9._-]{1,79}$'),
  display_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','ACTIVE','DISABLED')),
  profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jarviser_tasks (
  task_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 180),
  description TEXT NOT NULL DEFAULT '',
  task_type TEXT NOT NULL DEFAULT 'GENERAL',
  execution_mode TEXT NOT NULL DEFAULT 'SIMULATION' CHECK (execution_mode = 'SIMULATION'),
  status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (status IN (
    'DRAFT','VALIDATING','QUEUED','RUNNING','RETRY_WAIT','VERIFYING',
    'NEEDS_REVIEW','VERIFIED','APPROVED','COMPLETED','FAILED','REJECTED','CANCELLED'
  )),
  contract JSONB NOT NULL,
  requested_capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  idempotency_key TEXT,
  created_by TEXT NOT NULL DEFAULT 'admin',
  assigned_agent_key TEXT REFERENCES jarviser_agents(agent_key) ON DELETE RESTRICT,
  max_attempts SMALLINT NOT NULL DEFAULT 2 CHECK (max_attempts BETWEEN 1 AND 2),
  attempt_count SMALLINT NOT NULL DEFAULT 0 CHECK (attempt_count BETWEEN 0 AND 2),
  available_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  lease_owner TEXT,
  lease_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  CHECK (jsonb_typeof(contract) = 'object'),
  CHECK (jsonb_typeof(requested_capabilities) = 'array')
);
CREATE UNIQUE INDEX IF NOT EXISTS jarviser_tasks_idempotency_idx
  ON jarviser_tasks(created_by, idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS jarviser_tasks_status_created_idx
  ON jarviser_tasks(status, created_at DESC);
CREATE INDEX IF NOT EXISTS jarviser_tasks_agent_idx
  ON jarviser_tasks(assigned_agent_key, status, created_at DESC);

CREATE TABLE IF NOT EXISTS jarviser_attempts (
  attempt_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES jarviser_tasks(task_id) ON DELETE RESTRICT,
  attempt_number SMALLINT NOT NULL CHECK (attempt_number BETWEEN 1 AND 2),
  provider_key TEXT NOT NULL DEFAULT '',
  model_key TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('STARTED','SUCCEEDED','FAILED','TIMED_OUT','CANCELLED')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ,
  duration_ms INTEGER CHECK (duration_ms IS NULL OR duration_ms >= 0),
  error_code TEXT NOT NULL DEFAULT '',
  UNIQUE(task_id, attempt_number)
);
CREATE INDEX IF NOT EXISTS jarviser_attempts_task_idx
  ON jarviser_attempts(task_id, attempt_number DESC);

CREATE TABLE IF NOT EXISTS jarviser_artifacts (
  artifact_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES jarviser_tasks(task_id) ON DELETE RESTRICT,
  attempt_id UUID REFERENCES jarviser_attempts(attempt_id) ON DELETE RESTRICT,
  artifact_type TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  sha256 TEXT CHECK (sha256 IS NULL OR sha256 ~ '^[a-f0-9]{64}$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (jsonb_typeof(content) = 'object')
);
CREATE INDEX IF NOT EXISTS jarviser_artifacts_task_idx
  ON jarviser_artifacts(task_id, created_at DESC);

CREATE TABLE IF NOT EXISTS jarviser_verifications (
  verification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES jarviser_tasks(task_id) ON DELETE RESTRICT,
  artifact_id UUID REFERENCES jarviser_artifacts(artifact_id) ON DELETE RESTRICT,
  verifier_type TEXT NOT NULL CHECK (verifier_type IN ('DETERMINISTIC','EVIDENCE','MODEL_ASSISTED','HUMAN')),
  verdict TEXT NOT NULL CHECK (verdict IN ('PASS','FAIL','INCONCLUSIVE')),
  checks JSONB NOT NULL DEFAULT '[]'::jsonb,
  evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (jsonb_typeof(checks) = 'array'),
  CHECK (jsonb_typeof(evidence) = 'array')
);
CREATE INDEX IF NOT EXISTS jarviser_verifications_task_idx
  ON jarviser_verifications(task_id, created_at DESC);

CREATE TABLE IF NOT EXISTS jarviser_approvals (
  approval_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES jarviser_tasks(task_id) ON DELETE RESTRICT,
  decision TEXT NOT NULL CHECK (decision IN ('APPROVED','REJECTED')),
  actor TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS jarviser_approvals_task_idx
  ON jarviser_approvals(task_id, created_at DESC);

CREATE TABLE IF NOT EXISTS jarviser_events (
  event_id BIGSERIAL PRIMARY KEY,
  task_id UUID NOT NULL REFERENCES jarviser_tasks(task_id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  actor TEXT NOT NULL DEFAULT 'system',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (jsonb_typeof(details) = 'object')
);
CREATE INDEX IF NOT EXISTS jarviser_events_task_idx
  ON jarviser_events(task_id, created_at, event_id);
