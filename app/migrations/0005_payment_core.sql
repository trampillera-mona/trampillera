CREATE TABLE IF NOT EXISTS payment_intents (
 id UUID PRIMARY KEY, merchant_order_id TEXT NOT NULL, idempotency_key TEXT NOT NULL UNIQUE,
 provider_id TEXT NOT NULL CHECK (provider_id IN ('btcpay','lnbits','opennode')),
 amount_minor BIGINT NOT NULL CHECK (amount_minor > 0), currency CHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
 status TEXT NOT NULL DEFAULT 'CREATED' CHECK (status IN ('CREATED','PENDING','PROCESSING','PAID','FAILED','EXPIRED','CANCELLED','UNKNOWN','SIMULATED','PARTIALLY_PAID','REFUND_PENDING','REFUNDED','PARTIALLY_REFUNDED')),
 provider_reference TEXT NOT NULL DEFAULT '', expires_at TIMESTAMPTZ,
 metadata JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata)='object'),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS payment_intents_order_idx ON payment_intents(merchant_order_id,created_at DESC);
CREATE INDEX IF NOT EXISTS payment_intents_status_idx ON payment_intents(status,updated_at DESC);
CREATE TABLE IF NOT EXISTS payment_events (
 id BIGSERIAL PRIMARY KEY, payment_id UUID NOT NULL REFERENCES payment_intents(id),
 event_type TEXT NOT NULL, from_status TEXT, to_status TEXT NOT NULL,
 source TEXT NOT NULL CHECK (source IN ('ORCHESTRATOR','STATE_ENGINE','WEBHOOK','RECONCILIATION','ADMIN')),
 external_event_id TEXT NOT NULL DEFAULT '', payload_sha256 TEXT NOT NULL DEFAULT '',
 details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details)='object'), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS payment_events_payment_idx ON payment_events(payment_id,id);
CREATE UNIQUE INDEX IF NOT EXISTS payment_events_external_event_idx ON payment_events(source,external_event_id) WHERE external_event_id<>'';
CREATE TABLE IF NOT EXISTS payment_webhook_inbox (
 id BIGSERIAL PRIMARY KEY, provider_id TEXT NOT NULL CHECK (provider_id IN ('btcpay','lnbits','opennode')),
 external_event_id TEXT NOT NULL, payload_sha256 TEXT NOT NULL CHECK (payload_sha256 ~ '^[a-f0-9]{64}$'),
 signature_verified BOOLEAN NOT NULL DEFAULT FALSE, status TEXT NOT NULL DEFAULT 'RECEIVED' CHECK (status IN ('RECEIVED','REJECTED','PROCESSED','RETRY')),
 rejection_code TEXT NOT NULL DEFAULT '', received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), processed_at TIMESTAMPTZ,
 UNIQUE(provider_id,external_event_id)
);
CREATE INDEX IF NOT EXISTS payment_webhook_inbox_status_idx ON payment_webhook_inbox(status,received_at);
CREATE TABLE IF NOT EXISTS payment_reconciliation_runs (
 id BIGSERIAL PRIMARY KEY, status TEXT NOT NULL CHECK (status IN ('COMPLETED','COMPLETED_WITH_EXCEPTIONS','FAILED')),
 examined_count INTEGER NOT NULL DEFAULT 0 CHECK (examined_count>=0), matched_count INTEGER NOT NULL DEFAULT 0 CHECK (matched_count>=0),
 exception_count INTEGER NOT NULL DEFAULT 0 CHECK (exception_count>=0), notes JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(notes)='object'),
 started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), completed_at TIMESTAMPTZ
);
CREATE OR REPLACE FUNCTION prevent_payment_event_mutation() RETURNS trigger AS $$
BEGIN
 RAISE EXCEPTION 'payment_events is append-only';
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS payment_events_no_update ON payment_events;
CREATE TRIGGER payment_events_no_update BEFORE UPDATE OR DELETE ON payment_events
 FOR EACH ROW EXECUTE FUNCTION prevent_payment_event_mutation();
