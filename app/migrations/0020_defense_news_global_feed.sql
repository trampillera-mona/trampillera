-- Add Defense News Global RSS to the monitored intake registry.
-- Monitoring is enabled, but editorial/source permission is NOT granted.
INSERT INTO news_sources (
  source_key, name, publisher_url, feed_url, source_type,
  enabled, rights_status, attribution_required, terms_url, rights_notes,
  created_by, country_code, region_name, language_code, monitor_enabled
) VALUES (
  'defense-news-global',
  'Defense News · Global',
  'https://www.defensenews.com',
  'https://www.defensenews.com/arc/outboundfeeds/rss/category/global/?outputType=xml',
  'RSS',
  FALSE,
  'PENDING_REVIEW',
  TRUE,
  'https://www.defensenews.com/terms-of-use/',
  'Official Global RSS endpoint. Metadata intake only; RSS availability does not grant republication, image, or syndication rights. Keep disabled for publication until rights review.',
  'migration:0020_defense_news_global_feed',
  'INT',
  'International',
  'en',
  TRUE
)
ON CONFLICT (source_key) DO NOTHING;
