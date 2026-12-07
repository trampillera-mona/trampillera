import test from "node:test";
import assert from "node:assert/strict";
import { enumerateCombinations, selectCombinationSweep, MODEL_PROFILES, COMPUTE_ROUTES, rankResearchCandidates } from "../public/aquarelle/generation-combination-engine.js";

test("video sweep enumerates only video model profiles",()=>{
  const result=enumerateCombinations({modality:"video"});
  assert.ok(result.total>0);
  assert.ok(result.combinations.every(item=>item.modality==="video"));
  assert.ok(result.combinations.every(item=>["Wan 2.2","LTX-Video"].includes(item.model)));
});
test("free-first mode excludes paid compute routes",()=>{
  const result=enumerateCombinations({modality:"image"});
  assert.ok(result.combinations.every(item=>!["replicate","runpod","vast","modal","fal"].includes(item.routeId)));
});
test("paid routes appear only after explicit opt-in",()=>{
  const free=enumerateCombinations({modality:"audio"});
  const paid=enumerateCombinations({modality:"audio",includePaid:true});
  assert.ok(!free.combinations.some(item=>item.costClass==="PAID"));
  assert.ok(paid.combinations.some(item=>item.routeId==="replicate"));
});
test("route and quantization filters constrain the permutation space",()=>{
  const result=enumerateCombinations({modality:"video",route:"kaggle",precision:"FP8"});
  assert.ok(result.combinations.length>0);
  assert.ok(result.combinations.every(item=>item.routeId==="kaggle"&&item.quantization==="FP8"));
});
test("sweep output is bounded and reports that it did not probe or dispatch",()=>{
  const result=selectCombinationSweep({modality:"video",limit:5});
  assert.equal(result.shown,5);
  assert.equal(result.combinations.length,5);
  assert.equal(result.policy.providerProbesPerformed,false);
  assert.equal(result.policy.jobsDispatched,false);
  assert.equal(result.policy.spendAuthorized,false);
});
test("catalogues retain separate source, runtime and compute dimensions",()=>{
  assert.ok(MODEL_PROFILES.every(model=>model.sources.length&&model.runtimes.length));
  assert.ok(COMPUTE_ROUTES.some(route=>route.id==="kaggle"));
});

test("bounded display preserves the complete permutation set for export",()=>{
  const result=selectCombinationSweep({modality:"video",limit:3});
  assert.equal(result.combinations.length,3);
  assert.equal(result.allCombinations.length,result.total);
  assert.ok(result.allCombinations.length>=result.combinations.length);
});

test("changing the modality changes the candidate set without changing the registry",()=>{
  const image=enumerateCombinations({modality:"image"});
  const video=enumerateCombinations({modality:"video"});
  assert.notEqual(image.total,video.total);
  assert.ok(image.combinations.every(item=>item.modality==="image"));
  assert.ok(video.combinations.every(item=>item.modality==="video"));
});

test("Hugging Face is absent from model sources and compute routes",()=>{
  const serialized=JSON.stringify({models:MODEL_PROFILES,routes:COMPUTE_ROUTES}).toLowerCase();
  assert.ok(!serialized.includes("hugging face"));
  assert.ok(!serialized.includes("huggingface"));
  assert.ok(!COMPUTE_ROUTES.some(route=>route.id==="public-spaces"));
});
test("automatic discovery fails closed when registry is unavailable",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async()=>({ok:false,status:503});
  try{
    const {discoverOptimalComputeRoute}=await import("../public/aquarelle/generation-combination-engine.js");
    const result=await discoverOptimalComputeRoute({modality:"video"});
    assert.equal(result.status,"DISCOVERY_UNAVAILABLE");
    assert.equal(result.selected,null);
  } finally {globalThis.fetch=original;}
});
test("automatic discovery requires verified, opted-in, live free capacity",async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async()=>({ok:true,json:async()=>({offers:[
    {name:"Unverified",status:"DISCOVERY_LEAD",optedIn:true,available:true,capabilities:["video","gpu"],free:true},
    {name:"No consent",status:"VERIFIED",optedIn:false,available:true,capabilities:["video","gpu"],free:true},
    {name:"No capacity",status:"VERIFIED",optedIn:true,available:false,capabilities:["video","gpu"],free:true},
    {name:"Paid offer",status:"VERIFIED",optedIn:true,available:true,capabilities:["video","gpu"],pricePerSecond:0.02},
    {name:"Eligible free node",status:"VERIFIED",optedIn:true,available:true,capabilities:["video","gpu"],free:true,vramGB:24}
  ]})});
  try{
    const {discoverOptimalComputeRoute}=await import("../public/aquarelle/generation-combination-engine.js");
    const result=await discoverOptimalComputeRoute({modality:"video"});
    assert.equal(result.status,"ELIGIBLE_OFFER_FOUND");
    assert.equal(result.selected.provider,"Eligible free node");
    assert.equal(result.candidates,1);
  } finally {globalThis.fetch=original;}
});

test("JARVISER research ranking returns only research leads and never dispatchable offers",()=>{
  const catalog={candidates:[
    {id:"wan",provider:"Wan",modality:["image_to_video"],priority:1,status:"RESEARCH_CANDIDATE"},
    {id:"paid",provider:"Paid API",modality:["video"],priority:0,status:"PAID_DISABLED"},
    {id:"hf",provider:"Blocked",modality:["video"],priority:0,status:"BLOCKED_HF_WEIGHT_HOST"},
    {id:"voice",provider:"OpenVoice",modality:["text_to_speech"],priority:1,status:"RESEARCH_CANDIDATE"}
  ]};
  const video=rankResearchCandidates(catalog,{modality:"video"});
  assert.deepEqual(video.map(item=>item.id),["wan"]);
  assert.equal(video[0].evidence,"STATIC_RESEARCH_ONLY");
  assert.equal(video[0].dispatchAllowed,false);
  assert.equal(video[0].spendAuthorized,false);
  const audio=rankResearchCandidates(catalog,{modality:"audio"});
  assert.deepEqual(audio.map(item=>item.id),["voice"]);
});
