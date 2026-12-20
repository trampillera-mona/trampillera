#!/usr/bin/env sh
set -eu

# Checks a publicly reachable PMTiles archive. This script does not upload,
# modify, or create an archive.
#
# Usage:
#   PMTILES_URL="https://host/path/region.pmtiles" ./scripts/nyam-nyam/smoke-test-pmtiles.sh
# Optional:
#   ORIGIN="https://trampillera.onrender.com" PMTILES_URL="..." ./scripts/nyam-nyam/smoke-test-pmtiles.sh

: "${PMTILES_URL:?Set PMTILES_URL to the exact .pmtiles archive URL}"

command -v curl >/dev/null 2>&1 || {
  echo "ERROR: curl is required." >&2
  exit 2
}

headers="$(mktemp)"
trap 'rm -f "$headers"' EXIT HUP INT TERM

echo "Checking byte-range response: $PMTILES_URL"
curl_args="-sS -L"
# Keep request arguments explicit so URLs and headers are passed safely.
if [ -n "${ORIGIN:-}" ]; then
  curl -sS -L -D "$headers" -o /dev/null \
    -H 'Range: bytes=0-0' \
    -H "Origin: $ORIGIN" \
    "$PMTILES_URL"
else
  curl -sS -L -D "$headers" -o /dev/null \
    -H 'Range: bytes=0-0' \
    "$PMTILES_URL"
fi

status="$(awk '/^HTTP\// { code=$2 } END { print code }' "$headers")"
if [ "$status" != "206" ]; then
  echo "FAIL: expected HTTP 206 Partial Content; received ${status:-unknown}." >&2
  cat "$headers" >&2
  exit 1
fi
echo "PASS: HTTP 206 Partial Content"

if ! grep -Eiq '^Content-Range:[[:space:]]*bytes[[:space:]]+0-0/' "$headers"; then
  echo "FAIL: missing or invalid Content-Range for bytes 0-0." >&2
  cat "$headers" >&2
  exit 1
fi
echo "PASS: Content-Range is present"

if ! grep -Eiq '^Accept-Ranges:[[:space:]]*bytes' "$headers"; then
  echo "FAIL: Accept-Ranges: bytes is missing." >&2
  cat "$headers" >&2
  exit 1
fi
echo "PASS: Accept-Ranges: bytes"

if ! grep -Eiq '^ETag:' "$headers"; then
  echo "WARN: ETag header is absent; conditional range validation may be limited."
else
  echo "PASS: ETag is present"
fi

if [ -n "${ORIGIN:-}" ]; then
  if grep -Eiq '^Access-Control-Allow-Origin:[[:space:]]*\*' "$headers" ||
     grep -Fqi "Access-Control-Allow-Origin: $ORIGIN" "$headers"; then
    echo "PASS: CORS response includes the requested origin"
  else
    echo "FAIL: CORS response does not allow $ORIGIN" >&2
    cat "$headers" >&2
    exit 1
  fi
fi

echo "RESULT: HTTP range smoke test passed. This does not validate PMTiles archive contents or MapLibre rendering."
