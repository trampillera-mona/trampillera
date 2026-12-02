const TASK_TYPES = new Set(["INTELLIGENCE", "MEDIA_DRAFT", "AUTOMATION_PLAN", "COMMERCE_SIMULATION"]);

export function validatePilotTask(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { valid:false, error:"task_must_be_object" };
  const title = typeof input.title === "string" ? input.title.trim().slice(0,160) : "";
  const prompt = typeof input.prompt === "string" ? input.prompt.trim().slice(0,6000) : "";
  const taskType = typeof input.task_type === "string" ? input.task_type.trim().toUpperCase() : "";
  const classification = typeof input.classification === "string" ? input.classification.trim().toUpperCase() : "";
  if (!title) return { valid:false, error:"title_required" };
  if (!prompt) return { valid:false, error:"prompt_required" };
  if (!TASK_TYPES.has(taskType)) return { valid:false, error:"task_type_not_allowed" };
  if (!classification) return { valid:false, error:"classification_required" };
  if (classification !== "PUBLIC") return { valid:false, error:"pilot_accepts_public_data_only" };
  return { valid:true, value:{ title, prompt, task_type:taskType, classification:"PUBLIC" } };
}

export function orderPilotProviders(providers) {
  const priority = new Map([["aihorde-anonymous",0],["ovh-anonymous",1]]);
  return [...providers].sort((a,b) => (priority.get(a.provider) ?? 99) - (priority.get(b.provider) ?? 99));
}
