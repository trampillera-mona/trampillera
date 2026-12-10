import test from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import {calculateNtpSample,createUtcUaTimeService,DEFAULT_UTC_CH_CONTROL_SERVERS,filterNtpSamples,parseNtpResponse,queryNtpServer} from "../app/utcua-time-service.js";
const sample=(offsetMs,delayMs=8,stratum=1)=>({offsetMs,delayMs,roundTripMs:delayMs+2,stratum});
function writeTimestamp(buffer,offset,unixMs){const value=unixMs+2208988800*1000;buffer.writeUInt32BE(Math.floor(value/1000)>>>0,offset);buffer.writeUInt32BE(Math.floor(((value%1000)/1000)*2**32)>>>0,offset+4);}
test("four-timestamp NTP calculation computes offset and network delay",()=>{const r=calculateNtpSample({t1:1000,t2:1010,t3:1012,t4:1020,roundTripMs:20});assert.equal(r.offsetMs,1);assert.equal(r.delayMs,18);assert.equal(r.serverProcessingMs,2);});
test("NTP query validates mode, stratum and originate timestamp and uses monotonic RTT",async()=>{const wall=1700000000000;let calls=0;const socket=new EventEmitter();socket.close=()=>{};socket.send=(request,_p,_h,cb)=>{cb(null);const response=Buffer.alloc(48);response[0]=0x24;response[1]=1;request.copy(response,24,40,48);writeTimestamp(response,32,wall+10);writeTimestamp(response,40,wall+12);queueMicrotask(()=>socket.emit("message",response));};const r=await queryNtpServer("ntp-test",{socketFactory:()=>socket,nowWall:()=>wall,nowMono:()=>calls++===0?0:20});assert.equal(r.stratum,1);assert.ok(Math.abs(r.offsetMs-1)<0.01);assert.ok(Math.abs(r.delayMs-18)<0.01);assert.equal(r.roundTripMs,20);});
test("NTP parser rejects a mismatched originate timestamp and unsynchronized leap state",()=>{
  const packet=Buffer.alloc(48); packet[0]=0x24; packet[1]=1;
  assert.throws(()=>parseNtpResponse(packet,Buffer.alloc(8,1),{t1:1000,t4:1020,roundTripMs:20}),/originate timestamp mismatch/);
  packet[0]=0xe4; // LI=3, VN=4, server mode
  assert.throws(()=>parseNtpResponse(packet,Buffer.alloc(8),{t1:1000,t4:1020,roundTripMs:20}),/unsynchronized clock/);
});
test("sample filter rejects large offset outlier",()=>{const r=filterNtpSamples([sample(10),sample(10.2),sample(9.9),sample(10.1),sample(150)]);assert.equal(r.accepted.length,4);assert.equal(r.rejected,1);assert.equal(r.medianOffsetMs,10.05);});
test("service aggregates multiple samples from two UTC(UA) sources",async()=>{const values={"ntp-a":[sample(10),sample(10.2),sample(9.9),sample(140)],"ntp-b":[sample(10.1),sample(10.3),sample(10.2),sample(-90)]};const indexes=new Map();const service=createUtcUaTimeService({servers:["ntp-a","ntp-b"],samplesPerServer:4,sampleIntervalMs:0,query:async host=>{const i=indexes.get(host)||0;indexes.set(host,i+1);return values[host][i];}});const r=await service.refresh();assert.equal(r.status,"SYNCHRONIZED");assert.equal(r.authority,"UTC(UA)");assert.equal(r.sampleCount,8);assert.equal(r.acceptedSamples,6);assert.equal(r.rejectedSamples,2);assert.equal(r.offsetMs,10.1);assert.equal(r.servers[0].stratum,1);assert.ok(r.uncertaintyMs>=4);});
test("one healthy source can synchronize while the other degrades",async()=>{const service=createUtcUaTimeService({servers:["ntp-a","ntp-b"],samplesPerServer:3,sampleIntervalMs:0,query:async host=>{if(host==="ntp-b")throw Error("timeout");return sample(5,10);}});const r=await service.refresh();assert.equal(r.status,"SYNCHRONIZED");assert.equal(r.offsetMs,5);assert.equal(r.servers[1].status,"DEGRADED");assert.equal(r.rejectedSamples,3);});
test("service falls back to host time if fewer than three valid samples exist",async()=>{const service=createUtcUaTimeService({servers:["ntp-a"],samplesPerServer:3,sampleIntervalMs:0,query:async()=>{throw Error("blocked");}});const r=await service.refresh();assert.equal(r.status,"DEGRADED");assert.equal(r.timeSource,"HOST_SYSTEM_FALLBACK");assert.equal(r.acceptedSamples,0);assert.equal(r.rejectedSamples,3);});

test("high-delay source is excluded instead of pulling the UTC(UA) offset",async()=>{
  const service=createUtcUaTimeService({servers:["ntp-fast","ntp-slow"],samplesPerServer:3,sampleIntervalMs:0,
    query:async host=>host==="ntp-fast"?sample(5,10):sample(1200,1200)});
  const r=await service.refresh();
  assert.equal(r.status,"SYNCHRONIZED");
  assert.equal(r.offsetMs,5);
  assert.equal(r.servers[1].status,"DEGRADED");
  assert.equal(r.servers[1].acceptedSamples,0);
  assert.equal(r.servers[1].rejectedSamples,3);
});
test("conflicting low-delay sources force host-time fallback",async()=>{
  const service=createUtcUaTimeService({servers:["ntp-a","ntp-b"],samplesPerServer:3,sampleIntervalMs:0,
    query:async host=>sample(host==="ntp-a"?0:400,10)});
  const r=await service.refresh();
  assert.equal(r.status,"DEGRADED");
  assert.equal(r.timeSource,"HOST_SYSTEM_FALLBACK");
  assert.equal(r.offsetMs,null);
  assert.match(r.reason,/sources disagree/);
});

test("UTC(CH) METAS control registry is separate from UTC(UA) authority servers",()=>{assert.deepEqual(DEFAULT_UTC_CH_CONTROL_SERVERS,["ntp11.metas.ch","ntp12.metas.ch","ntp13.metas.ch"]);});
