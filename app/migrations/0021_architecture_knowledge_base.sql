-- Architecture Knowledge Base foundation.
-- Additive only: creates dedicated tables; does not alter existing application tables.
-- This migration is intentionally not executed by this change. The app migration runner
-- applies pending SQL migrations at application startup after an approved deployment.
-- Production release is blocked until the existing Render Postgres expiry/continuity
-- and backup/restore path have been resolved.

CREATE TABLE IF NOT EXISTS architecture_kb_records (
  id UUID PRIMARY KEY,
  record_key TEXT NOT NULL UNIQUE
    CHECK (record_key ~ '^[A-Z][A-Z0-9-]{2,63}$'),
  record_type TEXT NOT NULL
    CHECK (record_type IN (
      'REFERENCE','DECISION','CONSTRAINT','ARCHITECTURE','PROTOCOL',
      'IMPLEMENTATION','TEST','INCIDENT','PROPOSAL'
    )),
  domain TEXT NOT NULL CHECK (length(btrim(domain)) BETWEEN 1 AND 80),
  title TEXT NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 240),
  classification TEXT NOT NULL DEFAULT 'INTERNAL'
    CHECK (classification IN ('INTERNAL','CONFIDENTIAL','RESTRICTED')),
  lifecycle_status TEXT NOT NULL DEFAULT 'CANDIDATE'
    CHECK (lifecycle_status IN (
      'CANDIDATE','ACCEPTED_REFERENCE','PROPOSED','IN_PROGRESS',
      'IMPLEMENTED','TESTED','VERIFIED','DEPRECATED','REJECTED','UNKNOWN'
    )),
  implementation_status TEXT NOT NULL DEFAULT 'NOT_ASSESSED'
    CHECK (implementation_status IN (
      'NOT_ASSESSED','NOT_IMPLEMENTED','IN_PROGRESS',
      'IMPLEMENTED','TESTED','VERIFIED','DEPRECATED','UNKNOWN'
    )),
  current_version_id UUID,
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  archived_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS architecture_kb_record_versions (
  id UUID PRIMARY KEY,
  record_id UUID NOT NULL
    REFERENCES architecture_kb_records(id) ON DELETE RESTRICT,
  version_number INTEGER NOT NULL CHECK (version_number > 0),
  summary TEXT NOT NULL DEFAULT '',
  content_markdown TEXT NOT NULL,
  source_refs JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(source_refs) = 'array'),
  evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(evidence_refs) = 'array'),
  applicability JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(applicability) = 'array'),
  limitations JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(limitations) = 'array'),
  keywords TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  content_hash TEXT NOT NULL
    CHECK (content_hash ~ '^[a-f0-9]{64}$'),
  change_reason TEXT NOT NULL DEFAULT '',
  review_state TEXT NOT NULL DEFAULT 'PENDING_REVIEW'
    CHECK (review_state IN ('DRAFT','PENDING_REVIEW','APPROVED','REJECTED','SUPERSEDED')),
  created_by TEXT NOT NULL,
  reviewed_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ,
  UNIQUE (record_id, version_number),
  UNIQUE (id, record_id),
  CHECK (
    (review_state = 'APPROVED' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
    OR review_state <> 'APPROVED'
  )
);

ALTER TABLE architecture_kb_records
  ADD CONSTRAINT architecture_kb_records_current_version_fk
  FOREIGN KEY (current_version_id, id)
  REFERENCES architecture_kb_record_versions (id, record_id)
  ON DELETE RESTRICT
  DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE IF NOT EXISTS architecture_kb_record_links (
  id UUID PRIMARY KEY,
  from_record_id UUID NOT NULL
    REFERENCES architecture_kb_records(id) ON DELETE RESTRICT,
  to_record_id UUID NOT NULL
    REFERENCES architecture_kb_records(id) ON DELETE RESTRICT,
  relation_type TEXT NOT NULL
    CHECK (relation_type IN (
      'DEPENDS_ON','IMPLEMENTS','SUPERSEDES','RELATED_TO',
      'CONTRADICTS','DERIVED_FROM','EVIDENCED_BY'
    )),
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (from_record_id <> to_record_id),
  UNIQUE (from_record_id, to_record_id, relation_type)
);

CREATE TABLE IF NOT EXISTS architecture_kb_access_events (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL
    CHECK (event_type IN (
      'KB_SEARCHED','KB_RECORD_VIEWED','KB_VERSION_VIEWED',
      'KB_PROPOSAL_CREATED','KB_CHANGE_APPROVED',
      'KB_CHANGE_REJECTED','KB_EXPORT_REQUESTED'
    )),
  actor TEXT NOT NULL,
  record_id UUID
    REFERENCES architecture_kb_records(id) ON DELETE RESTRICT,
  record_version_id UUID
    REFERENCES architecture_kb_record_versions(id) ON DELETE RESTRICT,
  request_id TEXT,
  query_fingerprint TEXT,
  scope TEXT NOT NULL DEFAULT 'ADMIN',
  result_count INTEGER CHECK (result_count IS NULL OR result_count >= 0),
  details JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(details) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS architecture_kb_records_filter_idx
  ON architecture_kb_records (domain, record_type, lifecycle_status, implementation_status)
  WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS architecture_kb_records_classification_idx
  ON architecture_kb_records (classification, record_key);
CREATE INDEX IF NOT EXISTS architecture_kb_versions_record_idx
  ON architecture_kb_record_versions (record_id, version_number DESC);
CREATE INDEX IF NOT EXISTS architecture_kb_versions_review_idx
  ON architecture_kb_record_versions (review_state, created_at DESC);
CREATE INDEX IF NOT EXISTS architecture_kb_versions_search_idx
  ON architecture_kb_record_versions
  USING GIN (to_tsvector('simple', coalesce(summary, '') || ' ' || coalesce(content_markdown, '')));
CREATE INDEX IF NOT EXISTS architecture_kb_versions_keywords_idx
  ON architecture_kb_record_versions USING GIN (keywords);
CREATE INDEX IF NOT EXISTS architecture_kb_links_from_idx
  ON architecture_kb_record_links (from_record_id, relation_type);
CREATE INDEX IF NOT EXISTS architecture_kb_links_to_idx
  ON architecture_kb_record_links (to_record_id, relation_type);
CREATE INDEX IF NOT EXISTS architecture_kb_access_events_created_idx
  ON architecture_kb_access_events (created_at DESC);
CREATE INDEX IF NOT EXISTS architecture_kb_access_events_record_idx
  ON architecture_kb_access_events (record_id, created_at DESC);

-- The first release is read-only. Approved version bodies and access history are immutable.
CREATE OR REPLACE FUNCTION architecture_kb_reject_version_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Architecture KB versions are retained; create a new version instead.';
  END IF;

  IF OLD.review_state = 'APPROVED' THEN
    RAISE EXCEPTION 'Approved Architecture KB versions are immutable; create a new version instead.';
  END IF;

  IF NEW.id <> OLD.id
     OR NEW.record_id <> OLD.record_id
     OR NEW.version_number <> OLD.version_number THEN
    RAISE EXCEPTION 'Architecture KB version identity is immutable.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER architecture_kb_record_versions_immutable
  BEFORE UPDATE OR DELETE ON architecture_kb_record_versions
  FOR EACH ROW EXECUTE FUNCTION architecture_kb_reject_version_mutation();

CREATE OR REPLACE FUNCTION architecture_kb_reject_access_event_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Architecture KB access events are append-only.';
END;
$$;

CREATE TRIGGER architecture_kb_access_events_append_only
  BEFORE UPDATE OR DELETE ON architecture_kb_access_events
  FOR EACH ROW EXECUTE FUNCTION architecture_kb_reject_access_event_mutation();

CREATE OR REPLACE FUNCTION architecture_kb_validate_current_version()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  selected_state TEXT;
BEGIN
  IF NEW.current_version_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT review_state
    INTO selected_state
    FROM architecture_kb_record_versions
   WHERE id = NEW.current_version_id
     AND record_id = NEW.id;

  IF selected_state IS DISTINCT FROM 'APPROVED' THEN
    RAISE EXCEPTION 'Current Architecture KB version must be approved and belong to the record.';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER architecture_kb_current_version_guard
  BEFORE INSERT OR UPDATE OF current_version_id ON architecture_kb_records
  FOR EACH ROW EXECUTE FUNCTION architecture_kb_validate_current_version();

CREATE OR REPLACE FUNCTION architecture_kb_reject_record_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Architecture KB records are archived, not hard-deleted.';
END;
$$;

CREATE TRIGGER architecture_kb_records_no_hard_delete
  BEFORE DELETE ON architecture_kb_records
  FOR EACH ROW EXECUTE FUNCTION architecture_kb_reject_record_delete();
