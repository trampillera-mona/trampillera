-- Expose the public RGZ statistical snapshot for Serbia with source attribution.
-- Keep reuse-rights review explicitly pending; this exception is limited to official aggregate statistics.
UPDATE luximmo_source_registry
SET access_model='OPEN',
    metadata=metadata || '{"public_statistical_summary":"true","attribution_required":true,"public_note":"Official aggregate statistical summary from RGZ; reuse-rights review remains pending."}'::jsonb,
    updated_at=NOW()
WHERE source_key='serbia-rgz-quarterly-house-price-index'
  AND rights_status='UNREVIEWED'
  AND status<>'DISABLED';
