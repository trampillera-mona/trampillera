CREATE TABLE IF NOT EXISTS payment_provider_invoice_attempts (
  id UUID PRIMARY KEY,
  payment_id UUID NOT NULL UNIQUE REFERENCES payment_intents(id),
  provider_id TEXT NOT NULL CHECK (provider_id IN ('btcpay','lnbits','opennode')),
  status TEXT NOT NULL CHECK (status IN ('CREATING','CREATED','FAILED','UNKNOWN')),
  request_fingerprint TEXT NOT NULL CHECK (request_fingerprint ~ '^[a-f0-9]{64}$'),
  provider_reference TEXT NOT NULL DEFAULT '',
  checkout_url TEXT NOT NULL DEFAULT '',
  error_code TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (status = 'CREATED' AND provider_reference <> '' AND checkout_url <> '') OR
    (status <> 'CREATED')
  )
);
CREATE UNIQUE INDEX IF NOT EXISTS payment_provider_invoice_reference_idx
  ON payment_provider_invoice_attempts(provider_id, provider_reference)
  WHERE provider_reference <> '';
CREATE INDEX IF NOT EXISTS payment_provider_invoice_status_idx
  ON payment_provider_invoice_attempts(status, updated_at DESC);
