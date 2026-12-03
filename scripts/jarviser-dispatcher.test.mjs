import test from "node:test";
import assert from "node:assert/strict";
import { retrieveJARVISERKnowledge, dispatchJARVISERRequest, fetchLiveWeather } from "../app/jarviser-dispatcher.js";

test("retrieves verified TRAMPILLERA identity and governance facts",()=>{
  const facts=retrieveJARVISERKnowledge("Расскажи о системе TRAMPILLERA и JARVISER");
  assert.ok(facts.some(item=>item.id==="TRP-IDENTITY-001"));
  assert.ok(facts.some(item=>item.id==="TRP-JARVISER-002"));
  assert.ok(facts.every(item=>item.status==="VERIFIED"));
});

test("routes a broad Carpathians weather request to location clarification",async()=>{
  const result=await dispatchJARVISERRequest({message:"Расскажи о погоде в Карпатах",fetchImpl:async()=>{throw new Error("must not call") }});
  assert.equal(result.intent,"WEATHER");
  assert.match(result.directReply,/конкретный населённый пункт/);
});

test("routes weather follow-up to live weather using the prior location",async()=>{
  const calls=[];
  const fetchImpl=async url=>{
    calls.push(url);
    if(url.includes("geocoding-api")) return {ok:true,json:async()=>({results:[{name:"Белград",admin1:"Central Serbia",country:"Serbia",latitude:44.8,longitude:20.4}]})};
    return {ok:true,json:async()=>({current:{time:"2026-12-02T20:00",temperature_2m:4,apparent_temperature:1,relative_humidity_2m:70,precipitation:0,weather_code:0,wind_speed_10m:8}})};
  };
  const result=await dispatchJARVISERRequest({message:"А на данный момент?",messages:[{role:"user",content:"Какая погода в Белграде?"},{role:"user",content:"А на данный момент?"}],fetchImpl});
  assert.equal(result.intent,"WEATHER");
  assert.match(result.directReply,/Белград/);
  assert.equal(calls.length,2);
});

test("news route only formats approved feed results supplied by the server",async()=>{
  const result=await dispatchJARVISERRequest({message:"Покажи последние новости",loadNews:async()=>[{title:"Verified headline",source_name:"Editorial source",original_url:"https://example.test/story"}]});
  assert.equal(result.intent,"NEWS");
  assert.match(result.directReply,/Verified headline/);
});

test("system status route reports server-provided diagnostics",async()=>{
  const result=await dispatchJARVISERRequest({message:"Каково состояние системы TRAMPILLERA сейчас?",loadSystemStatus:async()=>"Core database: reachable."});
  assert.equal(result.intent,"SYSTEM_STATUS");
  assert.equal(result.directReply,"Core database: reachable.");
});

test("weather adapter uses only Open-Meteo fixed hosts and returns source timestamp",async()=>{
  const calls=[];
  const fetchImpl=async url=>{
    calls.push(new URL(url).hostname);
    if(url.includes("geocoding-api")) return {ok:true,json:async()=>({results:[{name:"Vranje",country:"Serbia",latitude:42.55,longitude:21.9}]})};
    return {ok:true,json:async()=>({current:{time:"2026-12-02T20:00",temperature_2m:5}})};
  };
  const result=await fetchLiveWeather("Vranje",fetchImpl);
  assert.equal(result.ok,true);
  assert.deepEqual(calls,["geocoding-api.open-meteo.com","api.open-meteo.com"]);
  assert.equal(result.observedAt,"2026-12-02T20:00");
});

test("descriptive TRAMPILLERA MEDIA questions use knowledge instead of the live-news feed",async()=>{
  let newsCalled=false;
  const result=await dispatchJARVISERRequest({
    message:"Очень детально об TRAMPILLERA MEDIA",
    loadNews:async()=>{newsCalled=true;return [];}
  });
  assert.equal(result.intent,"KNOWLEDGE");
  assert.equal(result.needsModel,true);
  assert.equal(newsCalled,false);
  assert.ok(result.knowledgeRefs.includes("TRP-MEDIA-002"));
  assert.ok(result.knowledgeRefs.includes("TRP-MEDIA-003"));
  assert.ok(result.knowledgeRefs.includes("TRP-MEDIA-010"));
});

test("default knowledge retrieval excludes non-verified records while Control Plane can inspect labelled states",()=>{
  const query="JARVISER Social Media Manager skill and publishing APIs";
  const publicFacts=retrieveJARVISERKnowledge(query,12);
  assert.ok(publicFacts.every(item=>item.status==="VERIFIED"));
  assert.equal(publicFacts.some(item=>item.id==="TRP-MEDIA-SMM-001"),false);
  const controlFacts=retrieveJARVISERKnowledge(query,12,{includeNonVerified:true});
  const skill=controlFacts.find(item=>item.id==="TRP-MEDIA-SMM-001");
  assert.ok(skill);
  assert.equal(skill.status,"DEFINED");
});
