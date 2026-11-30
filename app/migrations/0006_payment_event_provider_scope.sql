ALTER TABLE payment_events ADD COLUMN IF NOT EXISTS provider_id TEXT;
DROP INDEX IF EXISTS payment_events_external_event_idx;
CREATE UNIQUE INDEX IF NOT EXISTS payment_events_provider_external_event_idx
 ON payment_events(source,provider_id,external_event_id)
 WHERE external_event_id<>'';
