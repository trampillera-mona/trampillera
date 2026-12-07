import test from "node:test";
import assert from "node:assert/strict";
import { enumerateCombinations, selectCombinationSweep, MODEL_PROFILES, COMPUTE_ROUTES } from "../public/aquarelle/generation-combination-engine.js";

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

test("every candidate remains explicitly unverified until a real benchmark is recorded",()=>{
  const result=enumerateCombinations({modality:"video",includePaid:true});
  assert.ok(result.combinations.length>0);
  assert.ok(result.combinations.every(item=>item.status==="UNVERIFIED"));
  assert.ok(result.combinations.every(item=>item.modelEvidence==="MODEL_PROFILE_NOT_RUNTIME_VERIFIED"));
  assert.ok(result.combinations.every(item=>item.quantizationEvidence==="COMPATIBILITY_NOT_VERIFIED"));
});

test("GGUF variants are represented as distinct candidates, not silently merged",()=>{
  const result=enumerateCombinations({modality:"video",precision:"GGUF Q4_K_M"});
  assert.ok(result.combinations.every(item=>item.quantization==="GGUF Q4_K_M"));
});
