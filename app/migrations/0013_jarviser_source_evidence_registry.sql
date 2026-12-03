CREATE TABLE IF NOT EXISTS jarviser_sources (
  id BIGSERIAL PRIMARY KEY,
  source_key TEXT NOT NULL UNIQUE CHECK (source_key ~ '^[a-z0-9][a-z0-9._-]{1,79}$'),
  publisher_name TEXT NOT NULL,
  publisher_domain TEXT NOT NULL DEFAULT '',
  canonical_url TEXT NOT NULL UNIQUE,
  source_type TEXT NOT NULL CHECK (source_type IN ('WEB_PAGE','RSS_ITEM','ATOM_ITEM','VIDEO_METADATA','VIDEO_TRANSCRIPT','VIDEO_CAPTIONS','DOCUMENT_TEXT','API_RECORD')),
  access_basis TEXT NOT NULL CHECK (access_basis IN ('PUBLIC_ACCESS','LICENSED','USER_PROVIDED','OFFICIAL_API','AUTHORIZED_FEED')),
  rights_status TEXT NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (rights_status IN ('APPROVED','PENDING_REVIEW','RESTRICTED')),
  trust_tier TEXT NOT NULL DEFAULT 'UNASSESSED' CHECK (trust_tier IN ('UNASSESSED','PRIMARY','INSTITUTIONAL','ESTABLISHED_MEDIA','SPECIALIST','COMMUNITY','UNKNOWN')),
  trust_rationale TEXT NOT NULL DEFAULT '',
  allowed_uses JSONB NOT NULL DEFAULT '["read","summarize"]'::jsonb CHECK (jsonb_typeof(allowed_uses)='array'),
  language_code TEXT NOT NULL DEFAULT 'und',
  refresh_after_hours INTEGER NOT NULL DEFAULT 24 CHECK (refresh_after_hours BETWEEN 1 AND 8760),
  visibility_scope TEXT NOT NULL DEFAULT 'INTERNAL' CHECK (visibility_scope IN ('INTERNAL','PUBLIC')),
  source_status TEXT NOT NULL DEFAULT 'DISABLED' CHECK (source_status IN ('ACTIVE','DISABLED','QUARANTINED')),
  terms_url TEXT NOT NULL DEFAULT '',
  rights_notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jarviser_documents (
  id UUID PRIMARY KEY,
  source_id BIGINT NOT NULL REFERENCES jarviser_sources(id) ON DELETE RESTRICT,
  source_url TEXT NOT NULL,
  source_title TEXT NOT NULL DEFAULT '',
  source_type TEXT NOT NULL,
  access_basis TEXT NOT NULL,
  rights_status_snapshot TEXT NOT NULL,
  captured_at TIMESTAMPTZ NOT NULL,
  content_hash TEXT NOT NULL CHECK (content_hash ~ '^[a-f0-9]{64}$'),
  parser_version TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  text_content TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED' CHECK (verification_status IN ('UNVERIFIED','PARTIALLY_VERIFIED','VERIFIED','DISPUTED')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata)='object'),
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(source_id, content_hash)
);
CREATE INDEX IF NOT EXISTS jarviser_documents_status_idx ON jarviser_documents(verification_status, captured_at DESC);
CREATE INDEX IF NOT EXISTS jarviser_documents_source_idx ON jarviser_documents(source_id, captured_at DESC);

CREATE TABLE IF NOT EXISTS jarviser_evidence_reviews (
  id BIGSERIAL PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES jarviser_documents(id) ON DELETE RESTRICT,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('PARTIALLY_VERIFIED','VERIFIED','DISPUTED')),
  reviewer_id TEXT NOT NULL,
  method TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(evidence_refs)='array'),
  checked_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (verification_status <> 'VERIFIED' OR jsonb_array_length(evidence_refs) >= 2)
);
CREATE INDEX IF NOT EXISTS jarviser_evidence_reviews_document_idx ON jarviser_evidence_reviews(document_id, created_at DESC);

CREATE TABLE IF NOT EXISTS jarviser_claims (
  id BIGSERIAL PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES jarviser_documents(id) ON DELETE RESTRICT,
  claim_text TEXT NOT NULL,
  extraction_method TEXT NOT NULL DEFAULT 'MANUAL',
  extraction_model TEXT NOT NULL DEFAULT '',
  confidence NUMERIC(4,3) CHECK (confidence IS NULL OR confidence BETWEEN 0 AND 1),
  claim_status TEXT NOT NULL DEFAULT 'UNVERIFIED' CHECK (claim_status IN ('UNVERIFIED','PARTIALLY_VERIFIED','VERIFIED','DISPUTED')),
  reviewer_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS jarviser_claims_document_idx ON jarviser_claims(document_id, claim_status);

CREATE TABLE IF NOT EXISTS jarviser_claim_evidence (
  claim_id BIGINT NOT NULL REFERENCES jarviser_claims(id) ON DELETE CASCADE,
  evidence_document_id UUID NOT NULL REFERENCES jarviser_documents(id) ON DELETE RESTRICT,
  relation TEXT NOT NULL DEFAULT 'SUPPORTS' CHECK (relation IN ('SUPPORTS','CONTRADICTS','CONTEXT')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (claim_id, evidence_document_id, relation)
);

CREATE TABLE IF NOT EXISTS jarviser_intelligence_events (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  actor TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details)='object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS jarviser_intelligence_events_created_idx ON jarviser_intelligence_events(created_at DESC);

CREATE TABLE IF NOT EXISTS jarviser_claim_reviews (
  id BIGSERIAL PRIMARY KEY,
  claim_id BIGINT NOT NULL REFERENCES jarviser_claims(id) ON DELETE RESTRICT,
  verification_status TEXT NOT NULL CHECK (verification_status IN ('PARTIALLY_VERIFIED','VERIFIED','DISPUTED')),
  reviewer_id TEXT NOT NULL,
  method TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  evidence_refs JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(evidence_refs)='array'),
  independence_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
  checked_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (verification_status <> 'VERIFIED' OR (jsonb_array_length(evidence_refs) >= 2 AND independence_confirmed=TRUE))
);
CREATE INDEX IF NOT EXISTS jarviser_claim_reviews_claim_idx ON jarviser_claim_reviews(claim_id, created_at DESC);
