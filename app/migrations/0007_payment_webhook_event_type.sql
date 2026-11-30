ALTER TABLE payment_webhook_inbox
  ADD COLUMN IF NOT EXISTS event_type TEXT NOT NULL DEFAULT 'UNCLASSIFIED';

CREATE INDEX IF NOT EXISTS payment_webhook_inbox_event_type_idx
  ON payment_webhook_inbox(provider_id, event_type, received_at DESC);
