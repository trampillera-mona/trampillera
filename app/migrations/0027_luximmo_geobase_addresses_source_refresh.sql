-- Refresh the Luxembourg address source to the latest official CC0 GeoJSON release.
UPDATE luximmo_source_registry
SET endpoint='https://download.data.public.lu/resources/adresses-georeferencees-bd-adresses/20261214-033139/addresses.geojson',
    refresh_interval_hours=168,
    metadata=COALESCE(metadata,'{}'::jsonb) || '{"format":"GeoJSON FeatureCollection","dataset":"BD-Adresses","dataset_version":"2026-12-14","file_size_mb":77.2,"md5":"4519cc191d3c61e402ddb36551c121c8","license":"CC0","producer":"Administration du cadastre et de la topographie","notes":"Georeferenced address points; not all official addresses are included and points are not necessarily building entrances."}'::jsonb,
    status=CASE WHEN status='DISABLED' THEN status ELSE 'AVAILABLE' END,
    updated_at=NOW()
WHERE source_key='luxembourg-geobase-addresses';
