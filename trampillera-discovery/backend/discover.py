#!/usr/bin/env python3
"""Conservative LAN discovery. No credential guessing or RTSP path brute force."""
from __future__ import annotations
import argparse, concurrent.futures, ipaddress, json, socket, uuid
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from pathlib import Path
BASE_PORTS=(80,443,554,8000,8080,8081,8443,8899)
DEEP_PORTS=(81,82,5000,7001,9000,37777,34567)
MAX_HOSTS=1024
NAMESPACE=uuid.UUID("3b8f11b6-6ef8-4e7c-8a2c-8b9efb1f4e22")
WS_DISCOVERY='''<?xml version="1.0" encoding="UTF-8"?>
<e:Envelope xmlns:e="http://www.w3.org/2003/05/soap-envelope"
 xmlns:w="http://schemas.xmlsoap.org/ws/2004/08/addressing"
 xmlns:d="http://schemas.xmlsoap.org/ws/2005/04/discovery"
 xmlns:dn="http://www.onvif.org/ver10/network/wsdl">
 <e:Header><w:MessageID>uuid:7d3a6a20-5b39-4d7c-a11e-2e7e9a5a0a10</w:MessageID>
 <w:To>urn:schemas-xmlsoap-org:ws:2005:04:discovery</w:To><w:Action>http://schemas.xmlsoap.org/ws/2005/04/discovery/Probe</w:Action></e:Header>
 <e:Body><d:Probe><d:Types>dn:NetworkVideoTransmitter</d:Types></d:Probe></e:Body>
</e:Envelope>'''
def validate_subnet(value):
    network=ipaddress.ip_network(value,strict=False)
    if not isinstance(network,ipaddress.IPv4Network) or not network.is_private: raise ValueError("Only private IPv4 LAN subnets are allowed.")
    if network.num_addresses>MAX_HOSTS: raise ValueError(f"Subnet is too large. Limit: {MAX_HOSTS} addresses.")
    return network
def probe_port(host,port,timeout):
    try:
        with socket.create_connection((host,port),timeout): return True
    except OSError: return False
def discover_onvif(timeout=2.0):
    """Send one standards-based WS-Discovery Probe; no login or device configuration."""
    found={}
    try:
        with socket.socket(socket.AF_INET,socket.SOCK_DGRAM,socket.IPPROTO_UDP) as sock:
            sock.settimeout(timeout); sock.setsockopt(socket.IPPROTO_IP,socket.IP_MULTICAST_TTL,2)
            sock.sendto(WS_DISCOVERY.encode("utf-8"),("239.255.255.250",3702))
            while True:
                try: data,addr=sock.recvfrom(65535)
                except socket.timeout: break
                try:
                    root=ET.fromstring(data)
                    xaddrs=[]
                    for node in root.iter():
                        if node.tag.rsplit("}",1)[-1]=="XAddrs" and node.text:
                            xaddrs.extend(node.text.split())
                    key=addr[0]
                    found[key]={"id":str(uuid.uuid5(NAMESPACE,"onvif:"+key)),
                        "name":"ONVIF device — "+key,"url":xaddrs[0] if xaddrs else "http://"+key,
                        "kind":"ONVIF Network Video Transmitter","status":"TESTING","verified":False,
                        "notes":"ONVIF WS-Discovery response received. Stream URL and publication rights are not verified.",
                        "discovery":"ONVIF WS-Discovery","onvif_xaddrs":xaddrs,
                        "last_checked":datetime.now(timezone.utc).isoformat()}
                except ET.ParseError: continue
    except OSError: pass
    return list(found.values())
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
    # ONVIF is a standards-based multicast discovery step; no credentials are attempted.
    for item in discover_onvif(timeout=min(3.0,max(0.5,timeout*4))):
        if ipaddress.ip_address(item["url"].split("/")[2].split(":")[0]).version==4:
            if ipaddress.ip_address(item["url"].split("/")[2].split(":")[0]) in network:
                found["onvif:"+item["id"]]=item
    return sorted(found.values(),key=lambda x:(x["url"],x["id"]))
def main():
    p=argparse.ArgumentParser(description="Discover endpoints on your own private LAN.")
    p.add_argument("--subnet",required=True); p.add_argument("--out",default="sources.json")
    p.add_argument("--deep",action="store_true",help="Additional ports; no credential guessing.")
    p.add_argument("--timeout",type=float,default=0.45); a=p.parse_args()
    result=scan_subnet(a.subnet,a.deep,max(0.1,min(a.timeout,2.0)))
    Path(a.out).write_text(json.dumps(result,indent=2),encoding="utf-8")
    print(f"Found {len(result)} reachable endpoints. Saved to {Path(a.out).resolve()}")
    print("Reachable ports/ONVIF responses are NOT proof of a working media stream or publication permission.")
if __name__=="__main__": main()
