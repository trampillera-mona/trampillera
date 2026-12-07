/* AQUARELLE Generation Combination Engine — deterministic planning, never a provider probe. */
export const MODEL_PROFILES = Object.freeze([
  { id:"wan-2.2", name:"Wan 2.2", modality:"video", sources:["ModelScope","Hugging Face"], runtimes:["ComfyUI","Diffusers"], family:"video diffusion" },
  { id:"ltx-video", name:"LTX-Video", modality:"video", sources:["Hugging Face"], runtimes:["ComfyUI","Diffusers"], family:"video diffusion" },
  { id:"sdxl-1.0", name:"Stable Diffusion XL 1.0", modality:"image", sources:["Hugging Face","Civitai"], runtimes:["ComfyUI","Diffusers"], family:"image diffusion" },
  { id:"flux-dev", name:"FLUX.1-dev", modality:"image", sources:["Hugging Face","Civitai"], runtimes:["ComfyUI","Diffusers"], family:"image diffusion" },
  { id:"kokoro-tts", name:"Kokoro TTS", modality:"audio", sources:["Hugging Face"], runtimes:["Transformers","ONNX"], family:"speech synthesis" }
]);
export const COMPUTE_ROUTES = Object.freeze([
  { id:"kaggle", name:"Kaggle GPU notebook", cost:"FREE_TRIAL", access:"LOGIN_REQUIRED", evidence:"NOT_TESTED" },
  { id:"lightning", name:"Lightning AI Studio", cost:"FREE_TIER", access:"LOGIN_REQUIRED", evidence:"NOT_TESTED" },
  { id:"public-spaces", name:"Public model Spaces", cost:"QUOTA_LIMITED", access:"PUBLIC_QUEUE", evidence:"NOT_TESTED" },
  { id:"toce-node", name:"TOCE trusted node", cost:"FEDERATED", access:"OPT_IN_REQUIRED", evidence:"NO_VERIFIED_NODES" },
  { id:"replicate", name:"Replicate API", cost:"PAID", access:"CREDENTIAL_REQUIRED", evidence:"NOT_CONNECTED" },
  { id:"runpod", name:"RunPod GPU", cost:"PAID", access:"ACCOUNT_REQUIRED", evidence:"NOT_CONNECTED" },
  { id:"vast", name:"Vast.ai GPU", cost:"PAID", access:"ACCOUNT_REQUIRED", evidence:"NOT_CONNECTED" },
  { id:"modal", name:"Modal GPU", cost:"PAID_OR_CREDIT", access:"ACCOUNT_REQUIRED", evidence:"NOT_CONNECTED" },
  { id:"fal", name:"fal.ai API", cost:"PAID_OR_TRIAL", access:"CREDENTIAL_REQUIRED", evidence:"NOT_CONNECTED" }
]);
export const QUANTIZATION_MODES = Object.freeze([
  "FP16","BF16","FP8","INT8","INT4","GGUF Q4_K_M","GGUF Q5_K_M","GGUF Q8_0"
]);

const asSet = value => new Set(Array.isArray(value) ? value : []);
export function enumerateCombinations(options = {}) {
  const modality = ["image","video","audio"].includes(options.modality) ? options.modality : "video";
  const paid = options.includePaid === true;
  const routeFilter = options.route && options.route !== "ALL" ? options.route : null;
  const precision = options.precision && options.precision !== "ALL" ? options.precision : null;
  const models = MODEL_PROFILES.filter(model => model.modality === modality);
  const routes = COMPUTE_ROUTES.filter(route => (paid || !route.cost.startsWith("PAID")) &&
    (paid || !["PAID_OR_CREDIT","PAID_OR_TRIAL"].includes(route.cost)) &&
    (!routeFilter || route.id === routeFilter));
  const modes = precision ? QUANTIZATION_MODES.filter(mode => mode === precision) : [...QUANTIZATION_MODES];
  const combinations = [];
  for (const model of models) for (const source of model.sources) for (const runtime of model.runtimes)
    for (const route of routes) for (const quantization of modes) {
      const key = [model.id,source,runtime,route.id,quantization].join("|");
      combinations.push({
        id:key, model:model.name, modelId:model.id, modality, source, runtime,
        compute:route.name, routeId:route.id, costClass:route.cost, quantization,
        modelEvidence:"MODEL_PROFILE_NOT_RUNTIME_VERIFIED",
        quantizationEvidence:"COMPATIBILITY_NOT_VERIFIED",
        computeEvidence:route.evidence,
        status:"UNVERIFIED",
        lockKey:key.toUpperCase().replace(/[^A-Z0-9]+/g,"-")
      });
    }
  const preferredOrder = new Map(["kaggle","lightning","public-spaces","toce-node","replicate","runpod","vast","modal","fal"].map((id,i)=>[id,i]));
  combinations.sort((a,b)=>(preferredOrder.get(a.routeId)-preferredOrder.get(b.routeId)) ||
    a.model.localeCompare(b.model) || a.source.localeCompare(b.source) ||
    a.runtime.localeCompare(b.runtime) || a.quantization.localeCompare(b.quantization));
  return {
    modality, total:combinations.length, combinations,
    policy:{ providerProbesPerformed:false, jobsDispatched:false, spendAuthorized:false,
      note:"This is a deterministic catalogue permutation sweep. It does not log in, probe providers, download weights or execute models." }
  };
}
export function selectCombinationSweep(options = {}) {
  const result = enumerateCombinations(options);
  const limit = Number.isInteger(options.limit) ? Math.max(1,Math.min(100,options.limit)) : 16;
  return {...result, shown:Math.min(limit,result.total), combinations:result.combinations.slice(0,limit), allCombinations:result.combinations};
}

function byId(id) { return document.getElementById(id); }
function initCombinationLab() {
  const run = byId("combinationSweepRun");
  if (!run || run.dataset.bound === "true") return;
  run.dataset.bound = "true";
  let lastResult = null;
  const status = byId("combinationSweepStatus");
  const output = byId("combinationSweepResults");
  const exportButton = byId("combinationSweepExport");
  function performSweep() {
    const options = {
      modality:byId("combinationModality")?.value || "video",
      route:byId("combinationRoute")?.value || "ALL",
      precision:byId("combinationPrecision")?.value || "ALL",
      includePaid:byId("combinationIncludePaid")?.checked === true,
      limit:20
    };
    lastResult = selectCombinationSweep(options);
    const vram = byId("combinationVram")?.value || "unknown";
    if (status) status.textContent = "Live sweep: "+lastResult.total+" candidate combinations enumerated. "+(vram==="unknown"?"GPU memory target not supplied.":"Target GPU memory: "+vram+" GB; model-specific memory fit remains UNVERIFIED.")+" No provider was contacted and no job was launched.";
    if (output) {
      output.replaceChildren();
      if (!lastResult.combinations.length) {
        const empty=document.createElement("div"); empty.className="empty";
        empty.textContent="No candidates match these filters. If you selected a paid route, enable the paid-route search option to include it.";
        output.append(empty);
      }
      for (const item of lastResult.combinations) {
        const card=document.createElement("article"); card.className="combination-row";
        const title=document.createElement("strong"); title.textContent=item.model+" · "+item.quantization;
        const detail=document.createElement("small"); detail.textContent=item.source+" → "+item.runtime+" → "+item.compute;
        const state=document.createElement("span"); state.className="tag off"; state.textContent="UNVERIFIED";
        const key=document.createElement("code"); key.textContent=item.lockKey;
        card.append(title,detail,state,key); output.append(card);
      }
    }
    if (exportButton) exportButton.disabled = !lastResult.total;
  }
  run.addEventListener("click", performSweep);
  for (const id of ["combinationModality","combinationRoute","combinationPrecision","combinationVram","combinationIncludePaid"]) {
    byId(id)?.addEventListener("change", performSweep);
  }
  performSweep();
  exportButton?.addEventListener("click", () => {
    if (!lastResult) return;
    const payload={schema:"aquarelle.generation-combination-sweep.v1",createdAt:new Date().toISOString(),...lastResult,combinations:lastResult.allCombinations};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob), anchor=document.createElement("a");
    anchor.href=url; anchor.download="aquarelle-combination-sweep.json"; anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
}
if (typeof document !== "undefined") {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",initCombinationLab,{once:true});
  else initCombinationLab();
}
