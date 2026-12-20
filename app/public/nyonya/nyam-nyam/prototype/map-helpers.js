/* Pure, dependency-free NYAM-NYAM map helpers.
 * Loaded in browsers before map.js and imported by Node's built-in test runner.
 */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.NYAMMapHelpers = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';

  const SCOPE_RANK = Object.freeze({ city: 0, region: 1, country: 2, sea: 3 });

  function inferScopeFromZoom(zoom) {
    if (zoom >= 14.5) return 'city';
    if (zoom >= 9.5) return 'region';
    if (zoom >= 5.5) return 'country';
    return 'sea';
  }

  function buildOsmSearchUrl(title, city, lat, lng, zoom) {
    const query = encodeURIComponent([title, city].filter(Boolean).join(', '));
    const level = Number.isFinite(zoom) ? Math.round(zoom) : 17;
    const latitude = Number(lat).toFixed(5);
    const longitude = Number(lng).toFixed(5);
    return 'https://www.openstreetmap.org/search?query=' + query +
      '#map=' + level + '/' + latitude + '/' + longitude;
  }

  function filterGeoJsonByCategories(collection, categories, scope, scopeRank) {
    if (!collection || collection.type !== 'FeatureCollection' || !Array.isArray(collection.features)) {
      throw new TypeError('Expected a GeoJSON FeatureCollection.');
    }
    const active = new Set(categories || []);
    const rank = scopeRank || SCOPE_RANK;
    return {
      type: 'FeatureCollection',
      features: collection.features.filter(function(feature) {
        const properties = feature && feature.properties || {};
        if (!active.has(String(properties.category || ''))) return false;
        if (scope === undefined || scope === null) return true;
        const minimum = rank[properties.minScope] === undefined ? 0 : rank[properties.minScope];
        return minimum === rank[scope];
      })
    };
  }

  function buildCategoryFilter(categories, excludeClustered) {
    const categoryExpression = [
      'in',
      ['get', 'category'],
      ['literal', Array.from(categories || [])]
    ];
    return excludeClustered
      ? ['all', ['!', ['has', 'point_count']], categoryExpression]
      : categoryExpression;
  }

  function resolveByteRange(rangeHeader, size) {
    if (!Number.isSafeInteger(size) || size <= 0) {
      return { status: 416, contentRange: 'bytes */' + Math.max(0, Number(size) || 0) };
    }
    if (!rangeHeader) {
      return { status: 200, start: 0, end: size - 1, length: size };
    }
    const match = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
    if (!match || (!match[1] && !match[2])) {
      return { status: 416, contentRange: 'bytes */' + size };
    }
    let start;
    let end;
    if (!match[1]) {
      const suffixLength = Number(match[2]);
      if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) {
        return { status: 416, contentRange: 'bytes */' + size };
      }
      start = Math.max(0, size - suffixLength);
      end = size - 1;
    } else {
      start = Number(match[1]);
      end = match[2] ? Number(match[2]) : size - 1;
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || start > end) {
        return { status: 416, contentRange: 'bytes */' + size };
      }
      end = Math.min(end, size - 1);
    }
    return {
      status: 206,
      start: start,
      end: end,
      length: end - start + 1,
      contentRange: 'bytes ' + start + '-' + end + '/' + size
    };
  }

  return {
    inferScopeFromZoom: inferScopeFromZoom,
    buildOsmSearchUrl: buildOsmSearchUrl,
    filterGeoJsonByCategories: filterGeoJsonByCategories,
    buildCategoryFilter: buildCategoryFilter,
    resolveByteRange: resolveByteRange
  };
});
