/* Pure, dependency-free LUXIMMO-LUXIMMO map helpers.
 * Loaded in browsers before map.js and imported by Node's built-in test runner.
 */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LUXMapHelpers = api;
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
        return rank[scope] !== undefined && minimum <= rank[scope];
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


  function resolvePmtilesManifestUrl(rawUrl, baseUrl) {
    if (typeof rawUrl !== 'string') return undefined;
    const trimmed = rawUrl.trim();
    if (!trimmed || (!/^https:\/\//i.test(trimmed) && (!trimmed.startsWith('/') || trimmed.startsWith('//')))) return undefined;
    try {
      const base = baseUrl || (typeof location !== 'undefined' ? location.origin : '');
      if (!base) return undefined;
      const resolved = new URL(trimmed, base);
      if (resolved.protocol !== 'https:' && resolved.protocol !== 'http:') return undefined;
      if (resolved.username || resolved.password) return undefined;
      if (!resolved.pathname.toLowerCase().endsWith('.pmtiles')) return undefined;
      return resolved.href;
    } catch (_) {
      return undefined;
    }
  }

  async function loadLatestPinsUrl(options) {
    const settings = options || {};
    const manifestUrl = settings.manifestUrl || '/tiles/latest.json';
    let baseUrl = settings.baseUrl || '';
    if (!baseUrl && typeof location !== 'undefined') {
      try { baseUrl = new URL(manifestUrl, location.href).origin; } catch (_) { baseUrl = location.origin; }
    }
    const timeoutMs = Number.isFinite(settings.timeoutMs) && settings.timeoutMs > 0
      ? settings.timeoutMs : 2500;
    const fetchImpl = settings.fetchImpl || (typeof fetch === 'function' ? fetch : null);
    if (!fetchImpl || typeof AbortController === 'undefined') return undefined;

    const controller = new AbortController();
    let timer;
    let timeoutReject;
    const timeout = new Promise(function(_, reject) {
      timeoutReject = reject;
      timer = setTimeout(function() {
        controller.abort();
        reject(new Error('Manifest request timed out.'));
      }, timeoutMs);
    });

    try {
      const request = Promise.resolve().then(function() {
        return fetchImpl(manifestUrl, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal
        });
      }).then(async function(response) {
        if (!response || !response.ok) return undefined;
        const payload = await response.json();
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return undefined;
        if (typeof payload.version !== 'string' || !payload.version.trim()) return undefined;
        if (typeof payload.updatedAt !== 'string' || !Number.isFinite(Date.parse(payload.updatedAt))) return undefined;
        return resolvePmtilesManifestUrl(payload.pinsUrl, baseUrl);
      });
      return await Promise.race([request, timeout]);
    } catch (_) {
      return undefined;
    } finally {
      clearTimeout(timer);
      // Avoid an unhandled rejection if the timeout loses the race.
      if (timeoutReject) timeoutReject = null;
    }
  }

  return {
    inferScopeFromZoom: inferScopeFromZoom,
    buildOsmSearchUrl: buildOsmSearchUrl,
    filterGeoJsonByCategories: filterGeoJsonByCategories,
    buildCategoryFilter: buildCategoryFilter,
    resolveByteRange: resolveByteRange,
    loadLatestPinsUrl: loadLatestPinsUrl,
    resolvePmtilesManifestUrl: resolvePmtilesManifestUrl
  };
});
