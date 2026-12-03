-- Enable metadata-only discovery from the two already-approved official channels.
-- YouTube RSS is used only to discover public video IDs; oEmbed supplies display metadata.
-- No video downloads, transcript extraction, rehosting, or model training are enabled.
UPDATE jarviser_source_connectors c
SET config = c.config || jsonb_build_object(
      'feedUrl', 'https://www.youtube.com/feeds/videos.xml?channel_id=' ||
        CASE s.source_key
          WHEN 'freecodecamp-youtube' THEN 'UC8butISFwT-Wl7EV0hUK0BQ'
          WHEN 'harvard-cs50-youtube' THEN 'UCcabW7890RKJzL968QWEykA'
        END,
      'channelId', CASE s.source_key
          WHEN 'freecodecamp-youtube' THEN 'UC8butISFwT-Wl7EV0hUK0BQ'
          WHEN 'harvard-cs50-youtube' THEN 'UCcabW7890RKJzL968QWEykA'
        END,
      'discovery', 'youtube_rss_metadata_only',
      'transcripts', false,
      'videoDownload', false
    ),
    poll_interval_minutes = 360,
    updated_at = NOW()
FROM jarviser_sources s
WHERE c.source_id = s.id
  AND c.connector_key = s.source_key || '-oembed'
  AND s.source_key IN ('freecodecamp-youtube','harvard-cs50-youtube')
  AND s.source_status = 'ACTIVE'
  AND s.rights_status = 'APPROVED'
  AND c.connector_status = 'ACTIVE';
