'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const helperModule = require('../app/public/nyonya/nyam-nyam/prototype/map-helpers.js');
// Node 22 may expose a .js file from a nested ESM package as a namespace.
const {
  inferScopeFromZoom,
  buildOsmSearchUrl,
  filterGeoJsonByCategories,
  buildCategoryFilter,
  resolveByteRange
} = helperModule.default || helperModule;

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
