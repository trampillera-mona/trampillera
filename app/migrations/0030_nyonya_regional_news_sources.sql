-- NYONYA regional newsroom source candidates.
-- Monitoring is discoverable, but collection/publication stays disabled until a human approves rights.
INSERT INTO news_sources
  (source_key,name,publisher_url,feed_url,source_type,enabled,rights_status,attribution_required,
   terms_url,rights_notes,created_by,country_code,region_name,language_code,monitor_enabled)
VALUES
 ('bernama-en','BERNAMA · English','https://www.bernama.com/en/','https://www.bernama.com/en/rssfeed.php/','RSS',FALSE,'PENDING_REVIEW',TRUE,
  'https://www.bernama.com/','Official BERNAMA English RSS endpoint. Monitoring candidate only; confirm applicable reuse, attribution and commercial aggregation terms before enabling.','migration-0030','MY','Malaysia','en',TRUE),
 ('malaymail-malaysia','Malay Mail · Malaysia','https://www.malaymail.com/','https://www.malaymail.com/rss/malaysia','RSS',FALSE,'PENDING_REVIEW',TRUE,
  'https://www.malaymail.com/terms','Publisher Malaysia RSS endpoint. Monitoring candidate only; confirm applicable reuse, attribution and commercial aggregation terms before enabling.','migration-0030','MY','Malaysia','en',TRUE),
 ('malaymail-world','Malay Mail · World','https://www.malaymail.com/','https://www.malaymail.com/rss/world','RSS',FALSE,'PENDING_REVIEW',TRUE,
  'https://www.malaymail.com/terms','Publisher World RSS endpoint. Monitoring candidate only; select stories for local relevance and confirm applicable reuse, attribution and commercial aggregation terms before enabling.','migration-0030','INT','International','en',TRUE)
ON CONFLICT(source_key) DO UPDATE SET
  publisher_url=EXCLUDED.publisher_url,feed_url=EXCLUDED.feed_url,
  country_code=EXCLUDED.country_code,region_name=EXCLUDED.region_name,
  language_code=EXCLUDED.language_code,monitor_enabled=TRUE,updated_at=NOW();
