import test from "node:test";
import assert from "node:assert/strict";
import { createUtcUaTimeService } from "../app/utcua-time-service.js";

test("time service reports DEGRADED until an NTP response is verified", async () => {
  const service=createUtcUaTimeService({servers:["ntp-a"],query:async()=>{throw new Error("blocked")}});
  assert.equal(service.getStatus().status,"DEGRADED");
  const result=await service.refresh();
  assert.equal(result.status,"DEGRADED");
  assert.equal(result.timeSource,"HOST_SYSTEM_FALLBACK");
  assert.equal(result.servers[0].status,"ERROR");
});

test("time service uses UTC(UA) offset after a valid response", async () => {
  const service=createUtcUaTimeService({
    servers:["ntp-a","ntp-b"],
    query:async host=>host==="ntp-a"
      ? {host,stratum:2,offsetMs:12.25,roundTripMs:8,serverTime:new Date().toISOString()}
      : {host,stratum:2,offsetMs:13.25,roundTripMs:12,serverTime:new Date().toISOString()}
  });
  const result=await service.refresh();
  assert.equal(result.status,"SYNCHRONIZED");
  assert.equal(result.timeSource,"UTC(UA) NTP");
  assert.equal(result.offsetMs,12.75);
  assert.equal(result.servers.length,2);
  assert.ok(result.uncertaintyMs>=7);
  assert.equal(typeof service.now().getTime(),"number");
});

test("time service stays synchronized when one configured server fails", async () => {
  const service=createUtcUaTimeService({
    servers:["ntp-a","ntp-b"],
    query:async host=>{if(host==="ntp-b")throw new Error("timeout");return {host,stratum:2,offsetMs:-4,roundTripMs:10,serverTime:new Date().toISOString()};}
  });
  const result=await service.refresh();
  assert.equal(result.status,"SYNCHRONIZED");
  assert.equal(result.offsetMs,-4);
  assert.equal(result.servers.filter(x=>x.status==="ERROR").length,1);
});
