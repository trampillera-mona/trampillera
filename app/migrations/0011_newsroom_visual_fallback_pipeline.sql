ALTER TABLE news_items
  ADD COLUMN IF NOT EXISTS image_origin TEXT NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS image_credit TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS image_license TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS image_source_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS image_status TEXT NOT NULL DEFAULT 'PENDING';

ALTER TABLE news_items
  DROP CONSTRAINT IF EXISTS news_items_image_origin_check;
ALTER TABLE news_items
  ADD CONSTRAINT news_items_image_origin_check
  CHECK (image_origin IN ('UNKNOWN','PUBLISHER_IMAGE','NETWORK_REFERENCE','GENERATED_EDITORIAL_ILLUSTRATION'));

ALTER TABLE news_items
  DROP CONSTRAINT IF EXISTS news_items_image_status_check;
ALTER TABLE news_items
  ADD CONSTRAINT news_items_image_status_check
  CHECK (image_status IN ('PENDING','REFERENCE_LICENSED','GENERATED','EDITORIAL_REVIEW'));

CREATE INDEX IF NOT EXISTS news_items_image_status_idx
  ON news_items(image_status, created_at DESC);
