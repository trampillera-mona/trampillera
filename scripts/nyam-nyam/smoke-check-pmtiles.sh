#!/usr/bin/env bash
set -euo pipefail

ARCHIVE_URL="${1:?Usage: $0 https://host/path/archive.pmtiles [https://site-origin]}"
ORIGIN="${2:-https://trampillera.onrender.com}"

command -v curl >/dev/null 2>&1 || { echo "ERROR: curl is required." >&2; exit 2; }
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

header_value() {
  local name="$1" file="$2"
  awk -v key="$name" 'BEGIN{IGNORECASE=1} tolower($1)==tolower(key ":" ){sub(/^[^:]*:[[:space:]]*/, ""); gsub(/\r/,""); value=$0} END{print value}' "$file"
}

echo "1. CORS preflight"
preflight_status="$(curl -sS -L -X OPTIONS -D "$tmp/options.h" -o /dev/null -w '%{http_code}' "$ARCHIVE_URL" \
  -H "Origin: $ORIGIN" \
  -H 'Access-Control-Request-Method: GET' \
  -H 'Access-Control-Request-Headers: range, if-match')"
case "$preflight_status" in 200|204) ;; *) echo "FAIL: OPTIONS returned $preflight_status" >&2; cat "$tmp/options.h" >&2; exit 1;; esac
allow_origin="$(header_value Access-Control-Allow-Origin "$tmp/options.h")"
allow_headers="$(header_value Access-Control-Allow-Headers "$tmp/options.h")"
[[ "$allow_origin" == "$ORIGIN" || "$allow_origin" == "*" ]] || { echo "FAIL: CORS origin not allowed: $allow_origin" >&2; exit 1; }
[[ "$allow_headers" =~ [Rr]ange ]] || { echo "FAIL: CORS does not allow Range" >&2; exit 1; }
[[ "$allow_headers" =~ [Ii]f-[Mm]atch ]] || { echo "FAIL: CORS does not allow If-Match" >&2; exit 1; }
echo "PASS: preflight $preflight_status; Range and If-Match allowed"

echo "2. Byte range and ETag"
range_status="$(curl -sS -L -D "$tmp/range.h" -o /dev/null -w '%{http_code}' "$ARCHIVE_URL" \
  -H "Origin: $ORIGIN" -H 'Range: bytes=0-126')"
[[ "$range_status" == "206" ]] || { echo "FAIL: expected 206, got $range_status" >&2; cat "$tmp/range.h" >&2; exit 1; }
content_range="$(header_value Content-Range "$tmp/range.h")"
[[ "$content_range" =~ ^bytes[[:space:]]+0-126/ ]] || { echo "FAIL: invalid Content-Range: $content_range" >&2; exit 1; }
etag="$(header_value ETag "$tmp/range.h")"
[[ -n "$etag" ]] || { echo "FAIL: ETag header is missing" >&2; exit 1; }
expose="$(header_value Access-Control-Expose-Headers "$tmp/range.h")"
[[ "$expose" =~ [Ee][Tt][Aa][Gg] ]] || { echo "FAIL: ETag is not exposed to browser JavaScript" >&2; exit 1; }
echo "PASS: 206, Content-Range, ETag present and exposed"

echo "3. Matching If-Match"
match_status="$(curl -sS -L -o /dev/null -w '%{http_code}' "$ARCHIVE_URL" \
  -H "Origin: $ORIGIN" -H 'Range: bytes=0-126' -H "If-Match: $etag")"
[[ "$match_status" == "206" ]] || { echo "FAIL: matching If-Match expected 206, got $match_status" >&2; exit 1; }
echo "PASS: matching If-Match returned 206"

echo "4. Stale If-Match"
stale_status="$(curl -sS -L -o /dev/null -w '%{http_code}' "$ARCHIVE_URL" \
  -H "Origin: $ORIGIN" -H 'Range: bytes=0-126' -H 'If-Match: "stale-etag-check"')"
[[ "$stale_status" == "412" ]] || { echo "FAIL: stale If-Match expected 412, got $stale_status" >&2; exit 1; }
echo "PASS: stale If-Match returned 412"

echo "RESULT: HTTP/CORS smoke checks passed. PMTiles archive integrity and MapLibre rendering require separate checks."
