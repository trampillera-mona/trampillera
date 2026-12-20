'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
require('../app/public/nyonya/nyam-nyam/prototype/map-helpers.js');
// The app's nested package scope may treat browser .js files as ESM in Node.
const {
  inferScopeFromZoom,
  buildOsmSearchUrl,
  filterGeoJsonByCategories,
  buildCategoryFilter,
  resolveByteRange,
  loadLatestPinsUrl,
  resolvePmtilesManifestUrl
} = globalThis.NYAMMapHelpers;

const SAMPLE_COLLECTION = {
  type: 'FeatureCollection',
  features: [
    { type: 'Feature', geometry: { type: 'Point', coordinates: [102.2477, 2.1959] }, properties: { id: 'jonker', category: 'street-food', minScope: 'city' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [102.2449, 2.2145] }, properties: { id: 'market', category: 'market', minScope: 'city' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [102.2491, 2.1992] }, properties: { id: 'hulu', category: 'cafe', minScope: 'city' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [101.6869, 3.139] }, properties: { id: 'kl-hub', category: 'hub', minScope: 'country' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [102.25, 2.2] }, properties: { id: 'missing-category' } }
  ]
};

test('inferScopeFromZoom honours exact thresholds and transitions', () => {
  assert.equal(inferScopeFromZoom(16), 'city');
  assert.equal(inferScopeFromZoom(14.5), 'city');
  assert.equal(inferScopeFromZoom(14.49), 'region');
  assert.equal(inferScopeFromZoom(9.5), 'region');
  assert.equal(inferScopeFromZoom(9.49), 'country');
  assert.equal(inferScopeFromZoom(5.5), 'country');
  assert.equal(inferScopeFromZoom(5.49), 'sea');
  assert.equal(inferScopeFromZoom(3.5), 'sea');
});

test('GeoJSON category filtering drops inactive and untyped features', () => {
  const result = filterGeoJsonByCategories(SAMPLE_COLLECTION, ['street-food', 'cafe']);
  assert.equal(result.type, 'FeatureCollection');
  assert.deepEqual(result.features.map(feature => feature.properties.id), ['jonker', 'hulu']);
});

test('GeoJSON filtering can also enforce the selected minimum scope', () => {
  const result = filterGeoJsonByCategories(SAMPLE_COLLECTION, ['hub', 'street-food'], 'city');
  assert.deepEqual(result.features.map(feature => feature.properties.id), ['jonker']);
});

test('empty category selection returns an empty FeatureCollection', () => {
  assert.deepEqual(filterGeoJsonByCategories(SAMPLE_COLLECTION, []), {
    type: 'FeatureCollection',
    features: []
  });
});

test('MapLibre category expressions match clustered and unclustered layer needs', () => {
  assert.deepEqual(buildCategoryFilter(['market', 'dining'], false), [
    'in', ['get', 'category'], ['literal', ['market', 'dining']]
  ]);
  assert.deepEqual(buildCategoryFilter(['market'], true), [
    'all',
    ['!', ['has', 'point_count']],
    ['in', ['get', 'category'], ['literal', ['market']]]
  ]);
});

test('OSM URL encodes special characters and formats coordinates to five decimals', () => {
  const url = buildOsmSearchUrl('Jonker Walk & Night Market', 'Melaka', 2.1959123, 102.2477456);
  assert.equal(
    url,
    'https://www.openstreetmap.org/search?query=Jonker%20Walk%20%26%20Night%20Market%2C%20Melaka#map=17/2.19591/102.24775'
  );
});

test('OSM URL preserves negative latitude', () => {
  const url = buildOsmSearchUrl('Jakarta Hub', 'Jakarta', -6.2088, 106.8456);
  assert.match(url, /#map=17\/-6\.20880\/106\.84560$/);
});

test('byte range helper returns a correct partial-content range', () => {
  assert.deepEqual(resolveByteRange('bytes=10-19', 100), {
    status: 206, start: 10, end: 19, length: 10, contentRange: 'bytes 10-19/100'
  });
});

test('byte range helper supports open-ended and suffix ranges', () => {
  assert.deepEqual(resolveByteRange('bytes=95-', 100), {
    status: 206, start: 95, end: 99, length: 5, contentRange: 'bytes 95-99/100'
  });
  assert.deepEqual(resolveByteRange('bytes=-10', 100), {
    status: 206, start: 90, end: 99, length: 10, contentRange: 'bytes 90-99/100'
  });
});

test('invalid and unsatisfiable byte ranges return 416', () => {
  assert.equal(resolveByteRange('bytes=100-120', 100).status, 416);
  assert.equal(resolveByteRange('bytes=20-10', 100).status, 416);
  assert.equal(resolveByteRange('items=1-2', 100).status, 416);
  assert.equal(resolveByteRange(null, 0).status, 416);
});

test('missing Range header describes a full 200 response', () => {
  assert.deepEqual(resolveByteRange(null, 12), {
    status: 200, start: 0, end: 11, length: 12
  });
});


const VALID_MANIFEST = {
  version: '20261220-abc1234',
  pinsUrl: '/tiles/sea-discovery-pins.20261220-abc1234.pmtiles',
  updatedAt: '2026-12-20T09:00:00Z'
};

test('manifest loader resolves a root-relative PMTiles URL against the configured base', async () => {
  const fetchImpl = async () => new Response(JSON.stringify(VALID_MANIFEST), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
  assert.equal(
    await loadLatestPinsUrl({ baseUrl: 'https://tiles.example.net', fetchImpl }),
    'https://tiles.example.net/tiles/sea-discovery-pins.20261220-abc1234.pmtiles'
  );
});

test('manifest loader accepts a valid HTTPS archive URL and rejects malformed manifests', async () => {
  const absolute = { ...VALID_MANIFEST, pinsUrl: 'https://cdn.example.net/tiles/pins.pmtiles' };
  assert.equal(
    await loadLatestPinsUrl({ baseUrl: 'https://site.example', fetchImpl: async () => new Response(JSON.stringify(absolute)) }),
    absolute.pinsUrl
  );
  const invalid = [
    { ...VALID_MANIFEST, pinsUrl: 'javascript:alert(1)' },
    { ...VALID_MANIFEST, pinsUrl: '//evil.example/pins.pmtiles' },
    { ...VALID_MANIFEST, pinsUrl: '/tiles/pins.geojson' },
    { ...VALID_MANIFEST, version: '' },
    { ...VALID_MANIFEST, updatedAt: 'not-a-date' },
    []
  ];
  for (const payload of invalid) {
    assert.equal(
      await loadLatestPinsUrl({ baseUrl: 'https://site.example', fetchImpl: async () => new Response(JSON.stringify(payload)) }),
      undefined
    );
  }
});

test('manifest loader returns undefined for HTTP and JSON failures', async () => {
  assert.equal(
    await loadLatestPinsUrl({ fetchImpl: async () => new Response(null, { status: 404 }) }),
    undefined
  );
  assert.equal(
    await loadLatestPinsUrl({ fetchImpl: async () => ({ ok: true, json: async () => { throw new Error('bad json'); } }) }),
    undefined
  );
});

test('manifest loader times out even if the fetch implementation ignores abort', async () => {
  const fetchImpl = () => new Promise(() => {});
  const started = Date.now();
  const result = await loadLatestPinsUrl({ timeoutMs: 25, fetchImpl });
  assert.equal(result, undefined);
  assert.ok(Date.now() - started < 1000);
});

test('manifest URL resolver rejects protocol-relative URLs and non-PMTiles paths', () => {
  assert.equal(resolvePmtilesManifestUrl('//cdn.example.net/pins.pmtiles', 'https://site.example'), undefined);
  assert.equal(resolvePmtilesManifestUrl('/tiles/pins.geojson', 'https://site.example'), undefined);
  assert.equal(resolvePmtilesManifestUrl('/tiles/pins.pmtiles', 'https://site.example'), 'https://site.example/tiles/pins.pmtiles');
});


test('NYAM-NYAM browser assets use a CDN permitted by the Render CSP and retain fullscreen controls', () => {
  const pagePath = path.join(__dirname, '../app/public/nyonya/nyam-nyam/prototype/index.html');
  const page = readFileSync(pagePath, 'utf8');
  const mapPath = path.join(__dirname, '../app/public/nyonya/nyam-nyam/prototype/map.js');
  const map = readFileSync(mapPath, 'utf8');
  assert.ok(page.includes("https://cdn.jsdelivr.net/npm/maplibre-gl@6.23.0/dist/maplibre-gl.mjs"));
  assert.match(page, /cdn\.jsdelivr\.net\/npm\/maplibre-gl@6\.23\.0\/dist\/maplibre-gl\.css/);
  assert.match(page, /cdn\.jsdelivr\.net\/npm\/pmtiles@4\.3\.0\/dist\/pmtiles\.js/);
  assert.doesNotMatch(page, /https:\/\/unpkg\.com\/pmtiles/);
  assert.match(page, /id="mapFullscreenToggle"/);
  assert.match(map, /function toggleMapFullscreen\(/);
  assert.match(map, /map\.on\('error'/);
});


test('NYAM-NYAM exposes customer, food partner, manager, courier and mobility workspaces without claiming live integrations', () => {
  const pagePath = path.join(__dirname, '../app/public/nyonya/nyam-nyam/prototype/index.html');
  const page = readFileSync(pagePath, 'utf8');
  for (const id of ['network-customer', 'network-partner', 'network-manager', 'network-courier', 'network-mobility']) {
    assert.match(page, new RegExp('id="' + id + '"'));
  }
  for (const role of ['customer', 'partner', 'manager', 'courier', 'mobility']) {
    assert.match(page, new RegExp('data-network-tab="' + role + '"'));
  }
  assert.match(page, /INTERFACE PREVIEW · NOT CONNECTED/);
  assert.match(page, /No live departure times are shown/);
  assert.match(page, /Taxi booking unavailable/);
  assert.match(page, /No points or cashback are issued in this preview/);
  assert.match(page, /no account has been created/i);
});

test('MapLibre v6 loads as an ES module and never requests the removed classic bundle', () => {
  const pagePath = path.join(__dirname, '../app/public/nyonya/nyam-nyam/prototype/index.html');
  const page = readFileSync(pagePath, 'utf8');
  assert.doesNotMatch(page, /maplibre-gl@6\.23\.0\/dist\/maplibre-gl\.js/);
  assert.match(page, /maplibre-gl@6\.23\.0\/dist\/maplibre-gl\.mjs/);
  assert.match(page, /await import\(source\)/);
  assert.match(page, /window\.maplibregl=engine/);
  assert.match(page, /import\('\.\/map\.js'\)/);
  assert.match(page, /document\.readyState==='loading'/);
  assert.match(page, /else loadMap\(\)/);
  assert.match(page, /cdnjs\.cloudflare\.com\/ajax\/libs\/maplibre-gl/);
});

test('NYAM-NYAM member registration and Google OAuth routes are wired to persistent member records', async () => {
  const authPath = path.join(__dirname, '../app/nyam-auth.js');
  const migrationPath = path.join(__dirname, '../app/migrations/0031_nyam_member_accounts.sql');
  const serverPath = path.join(__dirname, '../app/server.js');
  const pagePath = path.join(__dirname, '../app/public/nyonya/nyam-nyam/prototype/index.html');
  const auth = await import('../app/nyam-auth.js');
  const migration = readFileSync(migrationPath, 'utf8');
  const server = readFileSync(serverPath, 'utf8');
  const page = readFileSync(pagePath, 'utf8');
  const routes = [];
  const router = { get:(route)=>routes.push('GET '+route), post:(route)=>routes.push('POST '+route) };
  const express = { Router:()=>router };
  assert.equal(typeof auth.createNyamAuthRouter, 'function');
  auth.createNyamAuthRouter({express,pool:{query:async()=>({rows:[]})},sessionSecret:'s'.repeat(40)});
  for (const route of ['POST /register','POST /login','GET /me','POST /logout','GET /google/start','GET /google/callback','GET /providers']) {
    assert.ok(routes.includes(route), 'missing route '+route);
  }
  assert.match(migration,/CREATE TABLE IF NOT EXISTS nyam_members/);
  assert.match(migration,/google_sub TEXT UNIQUE/);
  assert.match(migration,/password_hash TEXT/);
  assert.match(server,/app\.use\("\/api\/nyam-auth", createNyamAuthRouter/);
  assert.match(page,/id="authDialog"/);
  assert.match(page,/id="googleSignIn"/);
  assert.match(page,/id="authRole"/);
});
