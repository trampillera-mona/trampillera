#!/usr/bin/env python3
"""Loopback-only Flask API for local camera/NVR inventory."""
from __future__ import annotations
import json, os, re, threading, uuid, socket
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from urllib.error import URLError, HTTPError
from flask import Flask, jsonify, request, send_from_directory
from discover import scan_subnet
ROOT=Path(__file__).resolve().parent
REGISTRY=ROOT/"sources.json"
FRONTEND=ROOT.parent/"frontend"
app=Flask(__name__)
app.config["MAX_CONTENT_LENGTH"]=64*1024
lock=threading.RLock()
scan_state={"running":False,"done":True,"found":0,"error":None,"started_at":None}
ALLOWED={"TESTING","LIVE","PUBLIC IMAGE","OFFICIAL PORTAL","OFFLINE","PENDING"}
ID_RE=re.compile(r"^[a-f0-9-]{16,40}$")
def now(): return datetime.now(timezone.utc).isoformat()
def load_sources():
    if not REGISTRY.exists(): REGISTRY.write_text("[]\n",encoding="utf-8")
    try:
        data=json.loads(REGISTRY.read_text(encoding="utf-8"))
        return data if isinstance(data,list) else []
    except (json.JSONDecodeError,OSError): return []
def save_sources(items):
    tmp=REGISTRY.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(items,indent=2,ensure_ascii=False)+"\n",encoding="utf-8")
    tmp.replace(REGISTRY)
def safe_url(value):
    parsed=urlparse(value.strip())
    if parsed.scheme not in {"http","https","rtsp"} or not parsed.hostname: raise ValueError("URL must use http, https or rtsp and include a hostname.")
    if parsed.username or parsed.password: raise ValueError("Do not store credentials in source URLs.")
    return value.strip()
def probe_http(url):
    req=Request(url,headers={"User-Agent":"TRAMPILLERA-MEDIA-Local-Discovery/1.0"})
    try:
        with urlopen(req,timeout=5) as response:
            status=getattr(response,"status",200); ctype=response.headers.get("Content-Type","").lower()
            body=response.read(256*1024); final_url=response.geturl()
            if status<200 or status>=300: return "OFFLINE",f"HTTP status {status}"
            if url.lower().split("?")[0].endswith(".m3u8"):
                playlist=body.decode("utf-8","replace")
                if "#EXTM3U" not in playlist: return "TESTING","HTTP responded, but no valid HLS playlist was found."
                # For a master playlist, resolve one child media playlist before checking a segment.
                candidates=[line.strip() for line in playlist.splitlines() if line.strip() and not line.lstrip().startswith("#")]
                if not candidates: return "TESTING","HLS playlist has no media or variant URI to verify."
                target=__import__("urllib.parse",fromlist=["urljoin"]).urljoin(final_url,candidates[0])
                with urlopen(Request(target,headers={"User-Agent":"TRAMPILLERA-MEDIA-Local-Discovery/1.0"}),timeout=5) as child:
                    child_body=child.read(256*1024); child_url=child.geturl()
                    if "#EXTM3U" in child_body.decode("utf-8","replace"):
                        lines=[line.strip() for line in child_body.decode("utf-8","replace").splitlines() if line.strip() and not line.lstrip().startswith("#")]
                        if not lines: return "TESTING","Variant playlist returned but contains no media segment."
                        target=__import__("urllib.parse",fromlist=["urljoin"]).urljoin(child_url,lines[0])
                with urlopen(Request(target,headers={"User-Agent":"TRAMPILLERA-MEDIA-Local-Discovery/1.0"}),timeout=6) as segment:
                    sample=segment.read(4096)
                    if segment.status<200 or segment.status>=300 or not sample:
                        return "TESTING","Playlist returned, but the first media segment did not verify."
                return "LIVE","HLS playlist and first media segment both returned successfully."
            if ctype.startswith("image/") or url.lower().split("?")[0].endswith((".jpg",".jpeg",".png",".webp")):
                if body: return "PUBLIC IMAGE","Image endpoint returned content; freshness must be reviewed."
                return "TESTING","Image endpoint returned an empty response."
            return "OFFICIAL PORTAL",f"HTTP {status} response; not proof of a camera stream."
    except (HTTPError,URLError,TimeoutError,OSError,ValueError) as exc:
        return "OFFLINE",f"Connection failed: {type(exc).__name__}"
def verify(item):
    parsed=urlparse(item.get("url",""))
    if parsed.scheme in {"http","https"}: status,note=probe_http(item["url"])
    elif parsed.scheme=="rtsp":
        try:
            with socket.create_connection((parsed.hostname,parsed.port or 554),timeout=4): status,note="TESTING","RTSP TCP endpoint reachable; stream negotiation must be checked in an authorised player."
        except OSError: status,note="OFFLINE","RTSP TCP endpoint did not respond."
    else: status,note="OFFLINE","Unsupported URL scheme."
    item["status"]=status; item["last_checked"]=now(); item["check_note"]=note
    return item
def run_scan(subnet,deep):
    try:
        discovered=scan_subnet(subnet,deep=deep)
        with lock:
            current=load_sources(); known={x.get("id") for x in current}
            current.extend(x for x in discovered if x.get("id") not in known); save_sources(current)
            scan_state.update(running=False,done=True,found=len(discovered),error=None)
    except Exception as exc:
        with lock: scan_state.update(running=False,done=True,error=str(exc))
@app.get("/")
def home(): return send_from_directory(FRONTEND,"index.html")
@app.get("/api/sources")
def get_sources():
    with lock: return jsonify(load_sources())
@app.post("/api/scan")
def start_scan():
    data=request.get_json(silent=True) or {}; subnet=str(data.get("subnet","")).strip(); deep=bool(data.get("deep",False))
    with lock:
        if scan_state["running"]: return jsonify({"error":"A scan is already running."}),409
        scan_state.update(running=True,done=False,found=0,error=None,started_at=now())
    threading.Thread(target=run_scan,args=(subnet,deep),daemon=True).start()
    return jsonify({"accepted":True,"started_at":scan_state["started_at"]}),202
@app.get("/api/scan/status")
def get_scan_status():
    with lock: return jsonify(dict(scan_state))
@app.post("/api/check/<source_id>")
def check_source(source_id):
    if not ID_RE.match(source_id): return jsonify({"error":"Invalid source ID."}),400
    with lock:
        items=load_sources()
        for item in items:
            if item.get("id")==source_id:
                updated=verify(item); save_sources(items); return jsonify(updated)
    return jsonify({"error":"Source not found."}),404
@app.post("/api/sources")
def add_source():
    data=request.get_json(silent=True) or {}
    try: url=safe_url(str(data.get("url","")))
    except ValueError as exc: return jsonify({"error":str(exc)}),400
    item={"id":str(uuid.uuid4()),"name":str(data.get("name","New camera source"))[:120],"url":url,
          "kind":str(data.get("kind","Manual source"))[:80],"status":"TESTING","verified":False,
          "notes":str(data.get("notes",""))[:1000],"discovery":"Manual entry","created_at":now()}
    with lock:
        items=load_sources(); items.append(item); save_sources(items)
    return jsonify(item),201
@app.post("/api/sources/<source_id>")
def update_source(source_id):
    if not ID_RE.match(source_id): return jsonify({"error":"Invalid source ID."}),400
    data=request.get_json(silent=True) or {}
    with lock:
        items=load_sources()
        for item in items:
            if item.get("id")==source_id:
                if "name" in data: item["name"]=str(data["name"])[:120]
                if "url" in data:
                    try: item["url"]=safe_url(str(data["url"]))
                    except ValueError as exc: return jsonify({"error":str(exc)}),400
                if "status" in data:
                    status=str(data["status"]).upper()
                    if status not in ALLOWED: return jsonify({"error":"Unsupported status."}),400
                    item["status"]=status
                if "verified" in data: item["verified"]=bool(data["verified"])
                if "notes" in data: item["notes"]=str(data["notes"])[:1000]
                item["updated_at"]=now(); save_sources(items); return jsonify(item)
    return jsonify({"error":"Source not found."}),404
@app.delete("/api/sources/<source_id>")
def delete_source(source_id):
    with lock:
        items=load_sources(); updated=[x for x in items if x.get("id")!=source_id]
        if len(updated)==len(items): return jsonify({"error":"Source not found."}),404
        save_sources(updated)
    return jsonify({"deleted":True})
if __name__=="__main__":
    app.run(host=os.environ.get("DISCOVERY_HOST","127.0.0.1"),port=int(os.environ.get("PORT","8080")),debug=False,threaded=True)
