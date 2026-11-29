import test from "node:test";
import assert from "node:assert/strict";
import {
  validateTaskContract,
  canTransitionTask,
  transitionTask,
  getTaskPolicy
} from "../app/jarviser-core.js";

test("valid task contract normalizes to simulation mode and allowlisted capabilities", () => {
  const result = validateTaskContract({
    title:"  Draft a project summary  ",
    description:"Internal dry run",
    task_type:"content_draft",
    requested_capabilities:["analyze_text","draft_text","draft_text"],
    payload:{source:"provided text"}
  });
  assert.equal(result.valid,true);
  assert.deepEqual(result.value,{
    title:"Draft a project summary",
    description:"Internal dry run",
    task_type:"CONTENT_DRAFT",
    execution_mode:"SIMULATION",
    requested_capabilities:["analyze_text","draft_text"],
    payload:{source:"provided text"}
  });
});

test("task contract rejects live execution and unknown capabilities", () => {
  const live = validateTaskContract({title:"Run task",execution_mode:"LIVE"});
  assert.equal(live.valid,false);
  assert.ok(live.errors.includes("execution_mode_not_allowed"));

  const capability = validateTaskContract({
    title:"Run task",
    requested_capabilities:["send_email"]
  });
  assert.equal(capability.valid,false);
  assert.ok(capability.errors.includes("capability_not_allowlisted"));
});

test("task contract rejects malformed inputs and payloads", () => {
  assert.equal(validateTaskContract(null).valid,false);
  assert.ok(validateTaskContract({title:""}).errors.includes("title_required"));
  assert.ok(validateTaskContract({title:"Valid title",payload:[]}).errors.includes("payload_must_be_object"));
  assert.ok(validateTaskContract({title:"Valid title",requested_capabilities:"draft_text"}).errors.includes("requested_capabilities_must_be_array_max_8"));
});

test("task lifecycle only permits explicitly declared transitions", () => {
  assert.equal(canTransitionTask("DRAFT","VALIDATING"),true);
  assert.equal(canTransitionTask("RUNNING","VERIFYING"),true);
  assert.equal(canTransitionTask("COMPLETED","RUNNING"),false);
  assert.equal(canTransitionTask("UNKNOWN","RUNNING"),false);
  assert.deepEqual(transitionTask({task_id:"t1",status:"DRAFT"},"VALIDATING"),{
    ok:true,task:{task_id:"t1",status:"VALIDATING"}
  });
  assert.deepEqual(transitionTask({status:"COMPLETED"},"RUNNING"),{
    ok:false,error:"TASK_TRANSITION_NOT_ALLOWED"
  });
});

test("initial policy keeps worker and external side effects disabled", () => {
  assert.deepEqual(getTaskPolicy(),{
    executionMode:"SIMULATION",
    externalSideEffects:false,
    maxAttempts:2,
    workerEnabled:false,
    humanApprovalRequiredForCompletion:true,
    allowedCapabilities:["read_project_context","analyze_text","draft_text","validate_structure"]
  });
});
