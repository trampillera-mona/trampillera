#!/usr/bin/env bash
set -euo pipefail

# Build separate Southeast Asia PMTiles archives:
# 1) regional basemap clipped from a daily Protomaps planet archive
# 2) NYAM-NYAM discovery points tiled from the local GeoJSON fixture
#
# Requirements: pmtiles CLI, tippecanoe, curl, bash.
# Override PMTILES_SOURCE_URL when a specific available daily archive is required.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd -- "${SCRIPT_DIR}/../.." && pwd)"
OUTPUT_DIR="${REPO_ROOT}/dist/nyam-nyam/tiles"
PINS_GEOJSON="${REPO_ROOT}/app/public/nyonya/nyam-nyam/prototype/data/discovery-pins.geojson"
SEA_BBOX="${SEA_BBOX:-92.0,-11.5,141.5,28.5}"
MAX_ZOOM="${MAX_ZOOM:-15}"
MIN_ZOOM="${MIN_ZOOM:-3}"
BUILD_DATE="${PMTILES_BUILD_DATE:-$(date -u -d 'yesterday' +%Y%m%d)}"
PMTILES_SOURCE_URL="${PMTILES_SOURCE_URL:-https://build.protomaps.com/${BUILD_DATE}.pmtiles}"

for command in pmtiles tippecanoe curl; do
  command -v "${command}" >/dev/null 2>&1 || {
    echo "ERROR: required command not found: ${command}" >&2
    exit 1
  }
done

[[ -s "${PINS_GEOJSON}" ]] || {
  echo "ERROR: discovery GeoJSON not found: ${PINS_GEOJSON}" >&2
  exit 1
}

mkdir -p "${OUTPUT_DIR}"

echo "Checking source archive: ${PMTILES_SOURCE_URL}"
curl --fail --silent --show-error --range 0-0 --output /dev/null "${PMTILES_SOURCE_URL}" || {
  echo "ERROR: source archive is unavailable. Set PMTILES_SOURCE_URL to a published Protomaps archive." >&2
  exit 1
}

echo "Extracting Southeast Asia basemap (bbox: ${SEA_BBOX})"
pmtiles extract \
  "${PMTILES_SOURCE_URL}" \
  "${OUTPUT_DIR}/sea-basemap.pmtiles" \
  --bbox="${SEA_BBOX}" \
  --maxzoom="${MAX_ZOOM}"

echo "Building discovery point vector tiles"
tippecanoe \
  --output="${OUTPUT_DIR}/sea-discovery-pins.pmtiles" \
  --layer=discovery_pins \
  --minimum-zoom="${MIN_ZOOM}" \
  --maximum-zoom="${MAX_ZOOM}" \
  --drop-densest-as-needed \
  --extend-zooms-if-still-dropping \
  --force \
  "${PINS_GEOJSON}"

echo "Verifying generated PMTiles archives"
pmtiles verify "${OUTPUT_DIR}/sea-basemap.pmtiles"
pmtiles verify "${OUTPUT_DIR}/sea-discovery-pins.pmtiles"

echo "Build complete:"
printf '  %s\n' "${OUTPUT_DIR}/sea-basemap.pmtiles" "${OUTPUT_DIR}/sea-discovery-pins.pmtiles"
echo "These archives are build artifacts; upload them to a byte-range-capable object store before enabling browser PMTiles.Protocol()."
