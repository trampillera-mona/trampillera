-- Global URL deduplication across publishers and feed runs.
-- Preserve the strongest editorial state; archive only duplicate intake rows.
WITH ranked AS (
 SELECT id, ROW_NUMBER() OVER (
  PARTITION BY original_url
  ORDER BY (verification_status='VERIFIED') DESC,
           (publication_status='PUBLISHED') DESC, created_at ASC, id ASC
 ) AS rn
 FROM news_items WHERE original_url IS NOT NULL AND original_url<>''
), duplicates AS (
 UPDATE news_items i SET publication_status='ARCHIVED',
  verification_notes=concat_ws(E'\n',NULLIF(i.verification_notes,''),'Duplicate original URL archived by migration 0008; canonical record retained.'),
  updated_at=NOW()
 FROM ranked r WHERE i.id=r.id AND r.rn>1 RETURNING i.id
)
INSERT INTO news_item_events(news_item_id,event_type,actor,details)
SELECT id,'PUBLICATION_CHANGED','migration-0008',
 jsonb_build_object('reason','global_original_url_deduplication','publication_status','ARCHIVED')
FROM duplicates;

CREATE UNIQUE INDEX IF NOT EXISTS news_items_original_url_unique
 ON news_items(original_url) WHERE original_url IS NOT NULL AND original_url<>'' AND publication_status<>'ARCHIVED';
