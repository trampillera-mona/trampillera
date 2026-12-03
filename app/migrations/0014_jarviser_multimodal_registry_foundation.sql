-- JARVISER multimodal registry foundation.
-- Additive only: existing source, document, claim and evidence records remain canonical.

CREATE TABLE IF NOT EXISTS jarviser_source_connectors (
  id BIGSERIAL PRIMARY KEY,
  source_id BIGINT NOT NULL REFERENCES jarviser_sources(id) ON DELETE RESTRICT,
  connector_key TEXT NOT NULL UNIQUE CHECK (connector_key ~ '^[a-z0-9][a-z0-9._-]{1,99}$'),
  connector_type TEXT NOT NULL CHECK (connector_type IN ('OFFICIAL_API','AUTHORIZED_FEED','USER_PROVIDED')),
  connector_version TEXT NOT NULL DEFAULT '1',
  connector_status TEXT NOT NULL DEFAULT 'DISABLED' CHECK (connector_status IN ('ACTIVE','DISABLED','QUARANTINED')),
  credential_ref TEXT NOT NULL DEFAULT '',
  config JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(config)='object'),
  cursor_state JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(cursor_state)='object'),
  poll_interval_minutes INTEGER CHECK (poll_interval_minutes IS NULL OR poll_interval_minutes BETWEEN 5 AND 10080),
  last_checked_at TIMESTAMPTZ,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(source_id, connector_key)
);
CREATE INDEX IF NOT EXISTS jarviser_source_connectors_status_idx
  ON jarviser_source_connectors(connector_status, last_checked_at);

CREATE TABLE IF NOT EXISTS jarviser_intake_jobs (
  id UUID PRIMARY KEY,
  source_id BIGINT NOT NULL REFERENCES jarviser_sources(id) ON DELETE RESTRICT,
  connector_id BIGINT REFERENCES jarviser_source_connectors(id) ON DELETE RESTRICT,
  requested_by TEXT NOT NULL,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('SCHEDULED','MANUAL','WEBHOOK','USER_SUBMITTED')),
  status TEXT NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED','RUNNING','RETRY_WAIT','COMPLETED','REJECTED','FAILED','CANCELLED')),
  idempotency_key TEXT NOT NULL UNIQUE,
  external_item_key TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL,
  payload_hash TEXT CHECK (payload_hash IS NULL OR payload_hash ~ '^[a-f0-9]{64}$'),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  available_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  document_id UUID REFERENCES jarviser_documents(id) ON DELETE RESTRICT,
  failure_code TEXT NOT NULL DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata)='object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (finished_at IS NULL OR started_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS jarviser_intake_jobs_queue_idx
  ON jarviser_intake_jobs(status, available_at, created_at);
CREATE INDEX IF NOT EXISTS jarviser_intake_jobs_source_idx
  ON jarviser_intake_jobs(source_id, created_at DESC);

CREATE TABLE IF NOT EXISTS jarviser_media_assets (
  id UUID PRIMARY KEY,
  source_id BIGINT NOT NULL REFERENCES jarviser_sources(id) ON DELETE RESTRICT,
  document_id UUID REFERENCES jarviser_documents(id) ON DELETE RESTRICT,
  asset_kind TEXT NOT NULL CHECK (asset_kind IN ('VIDEO','AUDIO','IMAGE','TRANSCRIPT','CAPTIONS','FRAME')),
  source_uri TEXT NOT NULL,
  external_asset_key TEXT NOT NULL DEFAULT '',
  content_hash TEXT CHECK (content_hash IS NULL OR content_hash ~ '^[a-f0-9]{64}$'),
  mime_type TEXT NOT NULL DEFAULT '',
  duration_ms BIGINT CHECK (duration_ms IS NULL OR duration_ms >= 0),
  rights_status_snapshot TEXT NOT NULL CHECK (rights_status_snapshot IN ('APPROVED','PENDING_REVIEW','RESTRICTED')),
  storage_ref TEXT NOT NULL DEFAULT '',
  asset_status TEXT NOT NULL DEFAULT 'REGISTERED' CHECK (asset_status IN ('REGISTERED','AVAILABLE','UNAVAILABLE','QUARANTINED','PURGED')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata)='object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(source_id, external_asset_key, asset_kind)
);
CREATE INDEX IF NOT EXISTS jarviser_media_assets_document_idx
  ON jarviser_media_assets(document_id, created_at DESC);
CREATE INDEX IF NOT EXISTS jarviser_media_assets_source_idx
  ON jarviser_media_assets(source_id, asset_kind, created_at DESC);

CREATE TABLE IF NOT EXISTS jarviser_extraction_runs (
  id UUID PRIMARY KEY,
  media_asset_id UUID NOT NULL REFERENCES jarviser_media_assets(id) ON DELETE RESTRICT,
  document_id UUID REFERENCES jarviser_documents(id) ON DELETE RESTRICT,
  modality TEXT NOT NULL CHECK (modality IN ('AUDIO_TRANSCRIPTION','VIDEO_ANALYSIS','IMAGE_OCR','FRAME_ANALYSIS','MULTIMODAL')),
  status TEXT NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED','RUNNING','COMPLETED','PARTIAL','FAILED','CANCELLED')),
  provider TEXT NOT NULL,
  model_name TEXT NOT NULL,
  model_version TEXT NOT NULL DEFAULT '',
  prompt_version TEXT NOT NULL DEFAULT '',
  output_schema_version TEXT NOT NULL,
  input_hash TEXT NOT NULL CHECK (input_hash ~ '^[a-f0-9]{64}$'),
  provenance JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(provenance)='object'),
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ,
  error_code TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (finished_at IS NULL OR started_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS jarviser_extraction_runs_asset_idx
  ON jarviser_extraction_runs(media_asset_id, created_at DESC);

CREATE TABLE IF NOT EXISTS jarviser_media_segments (
  id BIGSERIAL PRIMARY KEY,
  extraction_run_id UUID NOT NULL REFERENCES jarviser_extraction_runs(id) ON DELETE RESTRICT,
  media_asset_id UUID NOT NULL REFERENCES jarviser_media_assets(id) ON DELETE RESTRICT,
  segment_kind TEXT NOT NULL CHECK (segment_kind IN ('TRANSCRIPT','CAPTION','OCR','FRAME_DESCRIPTION','SCENE_SUMMARY')),
  start_ms BIGINT NOT NULL CHECK (start_ms >= 0),
  end_ms BIGINT CHECK (end_ms IS NULL OR end_ms >= start_ms),
  text_content TEXT NOT NULL DEFAULT '',
  speaker_key TEXT NOT NULL DEFAULT '',
  content_hash TEXT CHECK (content_hash IS NULL OR content_hash ~ '^[a-f0-9]{64}$'),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata)='object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS jarviser_media_segments_timeline_idx
  ON jarviser_media_segments(media_asset_id, start_ms, end_ms);

CREATE TABLE IF NOT EXISTS jarviser_quality_assessments (
  id BIGSERIAL PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES jarviser_documents(id) ON DELETE RESTRICT,
  media_asset_id UUID REFERENCES jarviser_media_assets(id) ON DELETE RESTRICT,
  assessment_version TEXT NOT NULL,
  assessor_type TEXT NOT NULL CHECK (assessor_type IN ('HUMAN','MODEL','RULES','HYBRID')),
  assessor_id TEXT NOT NULL,
  dimensions JSONB NOT NULL CHECK (jsonb_typeof(dimensions)='object'),
  limitations JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(limitations)='array'),
  assessment_status TEXT NOT NULL CHECK (assessment_status IN ('DRAFT','REVIEW_REQUIRED','REVIEWED','REJECTED')),
  reviewed_by TEXT NOT NULL DEFAULT '',
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS jarviser_quality_assessments_document_idx
  ON jarviser_quality_assessments(document_id, created_at DESC);

CREATE TABLE IF NOT EXISTS jarviser_contradiction_groups (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','UNDER_REVIEW','RESOLVED','UNRESOLVED','DISMISSED')),
  rationale TEXT NOT NULL DEFAULT '',
  resolution_notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  resolved_by TEXT NOT NULL DEFAULT '',
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jarviser_contradiction_claims (
  group_id BIGINT NOT NULL REFERENCES jarviser_contradiction_groups(id) ON DELETE RESTRICT,
  claim_id BIGINT NOT NULL REFERENCES jarviser_claims(id) ON DELETE RESTRICT,
  relation TEXT NOT NULL CHECK (relation IN ('SUPPORTS','CONTRADICTS','CONTEXT')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY(group_id, claim_id, relation)
);
CREATE INDEX IF NOT EXISTS jarviser_contradiction_claims_claim_idx
  ON jarviser_contradiction_claims(claim_id, group_id);
