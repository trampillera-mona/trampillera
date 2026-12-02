import test from "node:test";
import assert from "node:assert/strict";
import { validatePilotTask, orderPilotProviders } from "../app/jarviser-pilot/policy.js";

test("pilot accepts only public, allowlisted simulation tasks", () => {
  const result = validatePilotTask({
    title:"Editorial outline",
    task_type:"media_draft",
    classification:"PUBLIC",
    prompt:"Analyze this public brief."
  });
  assert.equal(result.valid,true);
  assert.equal(result.value.task_type,"MEDIA_DRAFT");
});

test("pilot rejects missing data classification", () => {
  const result = validatePilotTask({ title:"Unclassified task", task_type:"INTELLIGENCE", prompt:"Potentially private text." });
  assert.deepEqual(result,{valid:false,error:"classification_required"});
});

test("pilot rejects confidential data", () => {
  const result = validatePilotTask({
    title:"Private task",
    task_type:"INTELLIGENCE",
    classification:"CONFIDENTIAL",
    prompt:"Do something private."
  });
  assert.deepEqual(result,{valid:false,error:"pilot_accepts_public_data_only"});
});

test("pilot rejects unsupported task types and missing prompts", () => {
  assert.equal(validatePilotTask({title:"x",task_type:"PAYMENT",prompt:"x"}).error,"task_type_not_allowed");
  assert.equal(validatePilotTask({title:"x",task_type:"INTELLIGENCE",prompt:" "}).error,"prompt_required");
});

test("AI Horde is the first attempted provider and OVH is fallback", () => {
  const ordered = orderPilotProviders([
    {provider:"ovh-anonymous"},
    {provider:"aihorde-anonymous"},
    {provider:"qwen"}
  ]);
  assert.deepEqual(ordered.map(item=>item.provider),["aihorde-anonymous","ovh-anonymous","qwen"]);
});
