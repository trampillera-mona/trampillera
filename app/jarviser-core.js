const TASK_STATUSES = new Set([
  "DRAFT","VALIDATING","QUEUED","RUNNING","RETRY_WAIT","VERIFYING",
  "NEEDS_REVIEW","VERIFIED","APPROVED","COMPLETED","FAILED","REJECTED","CANCELLED"
]);

const TRANSITIONS = Object.freeze({
  DRAFT:["VALIDATING","CANCELLED"],
  VALIDATING:["QUEUED","REJECTED","FAILED","CANCELLED"],
  QUEUED:["RUNNING","CANCELLED"],
  RUNNING:["RETRY_WAIT","VERIFYING","FAILED","CANCELLED"],
  RETRY_WAIT:["QUEUED","FAILED","CANCELLED"],
  VERIFYING:["NEEDS_REVIEW","VERIFIED","FAILED","CANCELLED"],
  NEEDS_REVIEW:["APPROVED","REJECTED","CANCELLED"],
  VERIFIED:["APPROVED","REJECTED"],
  APPROVED:["COMPLETED","CANCELLED"],
  COMPLETED:[],FAILED:[],REJECTED:[],CANCELLED:[]
});

const CAPABILITY_ALLOWLIST = new Set([
  "read_project_context",
  "analyze_text",
  "draft_text",
  "validate_structure"
]);

const cleanText = (value, max) => typeof value === "string" ? value.trim().slice(0,max) : "";

export function validateTaskContract(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { valid:false, errors:["contract_must_be_object"] };
  }
  const errors = [];
  const title = cleanText(input.title,180);
  const description = cleanText(input.description,4000);
  const taskType = cleanText(input.task_type || "GENERAL",64).toUpperCase();
  const mode = cleanText(input.execution_mode || "SIMULATION",32).toUpperCase();
  const capabilities = input.requested_capabilities ?? [];

  if (!title) errors.push("title_required");
  if (!/^[A-Z][A-Z0-9_]{1,63}$/.test(taskType)) errors.push("task_type_invalid");
  if (mode !== "SIMULATION") errors.push("execution_mode_not_allowed");
  if (!Array.isArray(capabilities) || capabilities.length > 8) {
    errors.push("requested_capabilities_must_be_array_max_8");
  } else {
    for (const capability of capabilities) {
      if (typeof capability !== "string" || !CAPABILITY_ALLOWLIST.has(capability)) {
        errors.push("capability_not_allowlisted");
        break;
      }
    }
  }
  const payload = input.payload ?? {};
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    errors.push("payload_must_be_object");
  }
  return {
    valid:errors.length===0,
    errors,
    value:errors.length ? null : {
      title,description,task_type:taskType,execution_mode:"SIMULATION",
      requested_capabilities:[...new Set(capabilities)],
      payload
    }
  };
}

export function canTransitionTask(from, to) {
  return TASK_STATUSES.has(from) && TASK_STATUSES.has(to) && TRANSITIONS[from].includes(to);
}

export function transitionTask(task, nextStatus) {
  if (!task || !canTransitionTask(task.status,nextStatus)) {
    return { ok:false, error:"TASK_TRANSITION_NOT_ALLOWED" };
  }
  return { ok:true, task:{...task,status:nextStatus} };
}

export function getTaskPolicy() {
  return Object.freeze({
    executionMode:"SIMULATION",
    externalSideEffects:false,
    maxAttempts:2,
    workerEnabled:false,
    humanApprovalRequiredForCompletion:true,
    allowedCapabilities:[...CAPABILITY_ALLOWLIST]
  });
}
