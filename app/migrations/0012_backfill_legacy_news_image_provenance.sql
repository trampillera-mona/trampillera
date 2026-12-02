-- Existing feed records already had an image URL before provenance fields existed.
-- Preserve those images, but classify them as publisher-supplied with rights still pending.
UPDATE news_items
SET image_origin='PUBLISHER_IMAGE',
    image_credit=CASE WHEN BTRIM(COALESCE(image_credit,''))='' THEN 'Publisher image · credit verification required' ELSE image_credit END,
    image_license=CASE WHEN BTRIM(COALESCE(image_license,''))='' OR image_license='Rights review required' THEN 'Rights review required' ELSE image_license END,
    image_source_url=CASE WHEN BTRIM(COALESCE(image_source_url,''))='' THEN original_url ELSE image_source_url END,
    image_status='EDITORIAL_REVIEW',
    updated_at=NOW()
WHERE BTRIM(COALESCE(image_url,''))<>''
  AND image_origin='UNKNOWN';
