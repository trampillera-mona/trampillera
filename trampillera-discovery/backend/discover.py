#!/usr/bin/env python3
"""Conservative LAN discovery. No credential guessing or RTSP path brute force."""
from __future__ import annotations
import argparse, concurrent.futures, ipaddress, json, socket, uuid
from datetime import datetime, timezone
from pathlib import Path
BASE_PORTS=(80,443,554,8000,8080,8081,8443,8899)
DEEP_PORTS=(81,82,5000,7001,9000,37777,34567)
MAX_HOSTS=1024
NAMESPACE=uuid.UUID("3b8f11b6-6ef8-4e7c-8a2c-8b9efb1f4e22")
def validate_subnet(value):
    network=ipaddress.ip_network(value,strict=False)
    if not isinstance(network,ipaddress.IPv4Network) or not network.is_private: raise ValueError("Only private IPv4 LAN subnets are allowed.")
    if network.num_addresses>MAX_HOSTS: raise ValueError(f"Subnet is too large. Limit: {MAX_HOSTS} addresses.")
    return network
def probe_port(host,port,timeout):
    try:
        with socket.create_connection((host,port),timeout): return True
    except OSError: return False
def scan_subnet(subnet,deep=False,timeout=0.45):
    network=validate_subnet(subnet); ports=BASE_PORTS+(DEEP_PORTS if deep else ())
    targets=[(str(ip),port) for ip in network.hosts() for port in ports]; found={}
    with concurrent.futures.ThreadPoolExecutor(max_workers=96) as pool:
        futures={pool.submit(probe_port,h,p,timeout):(h,p) for h,p in targets}
        for future in concurrent.futures.as_completed(futures):
            host,port=futures[future]
            try:
                if not future.result(): continue
            except Exception: continue
            proto="rtsp" if port==554 else ("https" if port in (443,8443) else "http")
            url=f"{proto}://{host}:{port}"; key=f"{host}:{port}"
            found[key]={"id":str(uuid.uuid5(NAMESPACE,key)),"name":f"Unidentified endpoint — {key}","url":url,
                "kind":"RTSP endpoint" if proto=="rtsp" else "HTTP endpoint","status":"TESTING","verified":False,
                "notes":"TCP port reachable only. Stream and usage rights are not verified.",
                "discovery":"LAN port scan","last_checked":datetime.now(timezone.utc).isoformat()}
    return sorted(found.values(),key=lambda x:(x["url"],x["id"]))
def main():
    p=argparse.ArgumentParser(description="Discover endpoints on your own private LAN.")
    p.add_argument("--subnet",required=True); p.add_argument("--out",default="sources.json")
    p.add_argument("--deep",action="store_true",help="Additional ports; no credential guessing.")
    p.add_argument("--timeout",type=float,default=0.45); a=p.parse_args()
    result=scan_subnet(a.subnet,a.deep,max(0.1,min(a.timeout,2.0)))
    Path(a.out).write_text(json.dumps(result,indent=2),encoding="utf-8")
    print(f"Found {len(result)} reachable endpoints. Saved to {Path(a.out).resolve()}")
    print("Reachable TCP ports are NOT proof of a working camera stream or publication permission.")
if __name__=="__main__": main()
