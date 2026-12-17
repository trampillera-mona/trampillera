# TRAMPILLERA MEDIA — Local Camera & NVR Discovery

Standalone **local-only** inventory for camera/NVR endpoints on a private network. It is separate from NYONYA.NEWS and is not intended for Render: a cloud server cannot discover devices on your home/office LAN.

## Structure

```text
trampillera-discovery/
  backend/app.py
  backend/discover.py
  backend/requirements.txt
  backend/sources.json (created automatically)
  frontend/index.html
```

## Run locally

Requires Python 3.10+.

```bash
cd trampillera-discovery/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python3 app.py
```

Open http://127.0.0.1:8080. The service binds to loopback by default. Keep the computer and cameras on the same LAN; do not expose this unauthenticated local tool to the public internet.

## Standalone scan

```bash
python3 discover.py --subnet 192.168.1.0/24 --out sources.json
python3 discover.py --subnet 192.168.1.0/24 --out sources.json --deep
```

Only private IPv4 subnets are accepted; scans are limited to 1,024 addresses. `--deep` checks extra common ports. No RTSP path guessing, password spraying, default-password attempts or access-control bypass.

## API

- `GET /api/sources` — registry
- `POST /api/scan` — `{"subnet":"192.168.1.0/24","deep":false}`
- `GET /api/scan/status` — scan state
- `POST /api/check/<id>` — technical source check
- `POST /api/sources` — add a source
- `POST /api/sources/<id>` — edit name/url/status/verified/notes
- `DELETE /api/sources/<id>` — delete source

## Status meanings

- `TESTING` — discovered endpoint or RTSP TCP endpoint; stream not proven.
- `LIVE` — valid HLS playlist returned; browser playback still needs confirmation.
- `PUBLIC IMAGE` — image endpoint returned content; freshness needs review.
- `OFFICIAL PORTAL` — web page responded; not a live camera feed.
- `OFFLINE` — no response or failed request.
- `PENDING` — awaiting manual review.

`verified` is a separate manual rights decision. Technical checks never set it true.

## Security and privacy

Use only on networks/devices you own or administer. Do not put credentials in URLs or commit them to `sources.json`. Do not publish private camera endpoints, audio, faces, licence plates or sensitive views without owner permission and privacy review. RTSP TCP reachability is not `LIVE`; validate an authorised RTSP stream in VLC or another authorised player. The 100-slot interface is capacity, not a claim that 100 cameras have been found.
