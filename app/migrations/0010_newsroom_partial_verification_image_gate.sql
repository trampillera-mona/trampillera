-- Partial verification is a first-class editorial state.
-- Public publication additionally requires a usable image URL.
UPDATE news_items
SET publication_status='DRAFT',published_by='',published_at_editorial=NULL,updated_at=NOW()
WHERE publication_status='PUBLISHED' AND BTRIM(COALESCE(image_url,''))='';

INSERT INTO news_item_events(news_item_id,event_type,actor,details)
SELECT id,'PUBLICATION_CHANGED','migration-0010',
       '{"reason":"PUBLICATION_REQUIRES_IMAGE","previousStatus":"PUBLISHED","newStatus":"DRAFT"}'::jsonb
FROM news_items
WHERE publication_status='DRAFT'
  AND BTRIM(COALESCE(image_url,''))=''
  AND EXISTS (
    SELECT 1 FROM news_item_events e
    WHERE e.news_item_id=news_items.id
      AND e.event_type='PUBLICATION_CHANGED'
      AND e.details->>'reason'='PUBLICATION_REQUIRES_IMAGE'
  ) = FALSE;

ALTER TABLE news_items
  DROP CONSTRAINT IF EXISTS news_items_verification_status_check;
ALTER TABLE news_items
  ADD CONSTRAINT news_items_verification_status_check
  CHECK (verification_status IN ('UNVERIFIED','PARTIALLY_VERIFIED','VERIFIED','DISPUTED'));

ALTER TABLE news_items
  DROP CONSTRAINT IF EXISTS news_items_published_image_required;
ALTER TABLE news_items
  ADD CONSTRAINT news_items_published_image_required
  CHECK (publication_status <> 'PUBLISHED' OR BTRIM(COALESCE(image_url,'')) <> '');

ALTER TABLE news_items
  DROP CONSTRAINT IF EXISTS news_items_image_url_https;
ALTER TABLE news_items
  ADD CONSTRAINT news_items_image_url_https
  CHECK (image_url = '' OR image_url ~ '^https://');
