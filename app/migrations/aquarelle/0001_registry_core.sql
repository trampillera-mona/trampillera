-- AQUARELLE isolated persistence schema v1.
-- Apply ONLY to a separately provisioned AQUARELLE PostgreSQL database.
-- This file is intentionally not wired into application startup or the shared migration runner.
-- No provider dispatch, paid spend, external uploads or media storage is enabled by this migration.

CREATE SCHEMA IF NOT EXISTS aquarelle;

CREATE TABLE aquarelle.model_registry (
  model_id TEXT PRIMARY KEY,
  schema_version TEXT NOT NULL CHECK (schema_version = 'aquarelle.model.v1'),
  record JSONB NOT NULL CHECK (jsonb_typeof(record) = 'object'),
  commercial_use TEXT NOT NULL CHECK (commercial_use IN ('allowed','restricted','prohibited','unknown','pending_legal_review')),
  source_status TEXT NOT NULL CHECK (source_status IN ('discovered','source_verified','source_unverified')),
  production_status TEXT NOT NULL CHECK (production_status IN ('pending','approved','blocked')),
  dispatch_allowed BOOLEAN NOT NULL DEFAULT FALSE CHECK (dispatch_allowed = FALSE),
  spend_authorized BOOLEAN NOT NULL DEFAULT FALSE CHECK (spend_authorized = FALSE),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE aquarelle.weight_artifacts (
  artifact_id TEXT PRIMARY KEY,
  model_id TEXT NOT NULL REFERENCES aquarelle.model_registry(model_id) ON DELETE RESTRICT,
  source_url TEXT,
  source_revision TEXT,
  sha256 CHAR(64) CHECK (sha256 IS NULL OR sha256 ~ '^[a-fA-F0-9]{64}$'),
  license_status TEXT NOT NULL CHECK (license_status IN ('verified','pending','restricted','unknown')),
  artifact_status TEXT NOT NULL CHECK (artifact_status IN ('research_lead','source_verified','artifact_verified','blocked','unavailable')),
  hf_excluded BOOLEAN NOT NULL DEFAULT TRUE CHECK (hf_excluded = TRUE),
  evidence JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(evidence) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (source_url IS NULL OR lower(source_url) !~ '(huggingface\\.co|hf\\.co|hf\\.space)')
);

CREATE INDEX weight_artifacts_model_idx ON aquarelle.weight_artifacts(model_id);

CREATE TABLE aquarelle.compute_offers (
  offer_id TEXT PRIMARY KEY,
  provider_id TEXT NOT NULL,
  node_id TEXT NOT NULL,
  owner_opt_in BOOLEAN NOT NULL DEFAULT FALSE,
  identity_status TEXT NOT NULL DEFAULT 'unknown' CHECK (identity_status IN ('unknown','pending','verified','rejected')),
  capacity_status TEXT NOT NULL DEFAULT 'unknown' CHECK (capacity_status IN ('unknown','available','busy','offline','expired')),
  heartbeat_at TIMESTAMPTZ,
  gpu_model TEXT,
  vram_mb INTEGER CHECK (vram_mb IS NULL OR vram_mb >= 0),
  slots_total INTEGER CHECK (slots_total IS NULL OR slots_total >= 0),
  slots_available INTEGER CHECK (slots_available IS NULL OR slots_available >= 0),
  price_per_hour NUMERIC(12,6) CHECK (price_per_hour IS NULL OR price_per_hour >= 0),
  currency CHAR(3),
  free_quota_seconds BIGINT CHECK (free_quota_seconds IS NULL OR free_quota_seconds >= 0),
  data_policy JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(data_policy) = 'object'),
  dispatch_allowed BOOLEAN NOT NULL DEFAULT FALSE CHECK (dispatch_allowed = FALSE),
  evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(evidence_refs) = 'array'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(provider_id, node_id),
  CHECK (slots_available IS NULL OR slots_total IS NULL OR slots_available <= slots_total)
);

CREATE INDEX compute_offers_eligibility_idx ON aquarelle.compute_offers(capacity_status, heartbeat_at);

CREATE TABLE aquarelle.benchmarks (
  benchmark_id TEXT PRIMARY KEY,
  model_id TEXT REFERENCES aquarelle.model_registry(model_id) ON DELETE RESTRICT,
  artifact_id TEXT REFERENCES aquarelle.weight_artifacts(artifact_id) ON DELETE RESTRICT,
  provider_id TEXT,
  node_id TEXT,
  runtime TEXT,
  runtime_version TEXT,
  gpu_model TEXT,
  vram_total_mb INTEGER CHECK (vram_total_mb IS NULL OR vram_total_mb >= 0),
  vram_peak_mb INTEGER CHECK (vram_peak_mb IS NULL OR vram_peak_mb >= 0),
  input_sha256 CHAR(64) CHECK (input_sha256 IS NULL OR input_sha256 ~ '^[a-fA-F0-9]{64}$'),
  output_sha256 CHAR(64) CHECK (output_sha256 IS NULL OR output_sha256 ~ '^[a-fA-F0-9]{64}$'),
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metrics) = 'object'),
  validation JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(validation) = 'object'),
  actual_cost_usd NUMERIC(12,6) CHECK (actual_cost_usd IS NULL OR actual_cost_usd >= 0),
  evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(evidence_refs) = 'array'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX benchmarks_model_created_idx ON aquarelle.benchmarks(model_id, created_at DESC);

CREATE TABLE aquarelle.generation_jobs (
  job_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key TEXT NOT NULL UNIQUE,
  model_id TEXT REFERENCES aquarelle.model_registry(model_id) ON DELETE RESTRICT,
  task_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','awaiting_approval','approved','queued','running','succeeded','failed','cancelled','blocked')),
  route_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(route_snapshot) = 'object'),
  input_manifest JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(input_manifest) = 'object'),
  retry_of UUID REFERENCES aquarelle.generation_jobs(job_id) ON DELETE RESTRICT,
  estimated_cost_usd NUMERIC(12,6) CHECK (estimated_cost_usd IS NULL OR estimated_cost_usd >= 0),
  actual_cost_usd NUMERIC(12,6) CHECK (actual_cost_usd IS NULL OR actual_cost_usd >= 0),
  spend_authorized BOOLEAN NOT NULL DEFAULT FALSE CHECK (spend_authorized = FALSE),
  approval_ref TEXT,
  approval_expires_at TIMESTAMPTZ,
  external_dispatch_started BOOLEAN NOT NULL DEFAULT FALSE CHECK (external_dispatch_started = FALSE),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX generation_jobs_status_created_idx ON aquarelle.generation_jobs(status, created_at DESC);

CREATE TABLE aquarelle.production_assets (
  asset_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID REFERENCES aquarelle.generation_jobs(job_id) ON DELETE RESTRICT,
  shot_id TEXT,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('video','audio','image','subtitle','project','other')),
  storage_ref TEXT,
  sha256 CHAR(64) CHECK (sha256 IS NULL OR sha256 ~ '^[a-fA-F0-9]{64}$'),
  media_probe JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(media_probe) = 'object'),
  ffprobe_pass BOOLEAN NOT NULL DEFAULT FALSE,
  decode_integrity_pass BOOLEAN NOT NULL DEFAULT FALSE,
  rights_status TEXT NOT NULL DEFAULT 'pending' CHECK (rights_status IN ('pending','approved','restricted','rejected','unknown')),
  quality_review_status TEXT NOT NULL DEFAULT 'pending' CHECK (quality_review_status IN ('pending','approved','rejected','not_applicable')),
  continuity_review_status TEXT NOT NULL DEFAULT 'pending' CHECK (continuity_review_status IN ('pending','approved','rejected','not_applicable')),
  vault_status TEXT NOT NULL DEFAULT 'quarantined' CHECK (vault_status IN ('staged','quarantined','verified','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_at TIMESTAMPTZ,
  CHECK (
    vault_status <> 'verified'
    OR (
      storage_ref IS NOT NULL
      AND sha256 IS NOT NULL
      AND ffprobe_pass = TRUE
      AND decode_integrity_pass = TRUE
      AND rights_status = 'approved'
      AND quality_review_status = 'approved'
      AND continuity_review_status IN ('approved','not_applicable')
      AND verified_at IS NOT NULL
    )
  )
);

CREATE INDEX production_assets_job_idx ON aquarelle.production_assets(job_id);
CREATE INDEX production_assets_vault_created_idx ON aquarelle.production_assets(vault_status, created_at DESC);

CREATE TABLE aquarelle.registry_evidence (
  evidence_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL CHECK (entity_type IN ('model','artifact','compute_offer','benchmark','job','asset')),
  entity_id TEXT NOT NULL,
  evidence_type TEXT NOT NULL,
  source_url TEXT,
  captured_at TIMESTAMPTZ,
  content_sha256 CHAR(64) CHECK (content_sha256 IS NULL OR content_sha256 ~ '^[a-fA-F0-9]{64}$'),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified','verified','rejected','stale')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (source_url IS NULL OR lower(source_url) !~ '(huggingface\\.co|hf\\.co|hf\\.space)')
);

CREATE INDEX registry_evidence_entity_idx ON aquarelle.registry_evidence(entity_type, entity_id);

CREATE TABLE aquarelle.audit_events (
  event_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_type TEXT NOT NULL CHECK (actor_type IN ('system','human','service')),
  actor_ref TEXT,
  event_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  correlation_id TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(payload) = 'object'),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX audit_events_entity_time_idx ON aquarelle.audit_events(entity_type, entity_id, occurred_at DESC);
CREATE INDEX audit_events_correlation_idx ON aquarelle.audit_events(correlation_id);
