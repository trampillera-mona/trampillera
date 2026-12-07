/* AQUARELLE Generation Combination Engine — provider-independent planning and TOCE discovery. */
export const MODEL_PROFILES = Object.freeze([
  { id:"wan-2.2", name:"Wan 2.2", modality:"video", sources:["ModelScope"], runtimes:["ComfyUI","Diffusers"], family:"video diffusion" },
  { id:"ltx-video", name:"LTX-Video", modality:"video", sources:["ModelScope","GitHub Releases"], runtimes:["ComfyUI","Diffusers"], family:"video diffusion" },
  { id:"sdxl-1.0", name:"Stable Diffusion XL 1.0", modality:"image", sources:["Civitai","GitHub Releases"], runtimes:["ComfyUI","Diffusers"], family:"image diffusion" },
  { id:"flux-dev", name:"FLUX.1-dev", modality:"image", sources:["Civitai","GitHub Releases"], runtimes:["ComfyUI","Diffusers"], family:"image diffusion" },
  { id:"kokoro-tts", name:"Kokoro TTS", modality:"audio", sources:["GitHub Releases"], runtimes:["ONNX"], family:"speech synthesis" }
]);
export const COMPUTE_ROUTES = Object.freeze([
  { id:"kaggle", name:"Kaggle GPU notebook", cost:"FREE_TIER_SUBJECT_TO_QUOTA", access:"LOGIN_REQUIRED", evidence:"NOT_TESTED" },
  { id:"lightning", name:"Lightning AI Studio", cost:"FREE_CREDITS_SUBJECT_TO_TERMS", access:"LOGIN_REQUIRED", evidence:"NOT_TESTED" },
  { id:"toce-node", name:"TOCE trusted node", cost:"FEDERATED", access:"OPT_IN_REQUIRED", evidence:"NO_VERIFIED_NODES" },
  { id:"replicate", name:"Replicate API", cost:"PAID", access:"CREDENTIAL_REQUIRED", evidence:"NOT_CONNECTED" },
  { id:"runpod", name:"RunPod GPU", cost:"PAID", access:"ACCOUNT_REQUIRED", evidence:"NOT_CONNECTED" },
  { id:"vast", name:"Vast.ai GPU", cost:"PAID", access:"ACCOUNT_REQUIRED", evidence:"NOT_CONNECTED" },
  { id:"modal", name:"Modal GPU", cost:"PAID_OR_CREDIT", access:"ACCOUNT_REQUIRED", evidence:"NOT_CONNECTED" },
  { id:"fal", name:"fal.ai API", cost:"PAID_OR_TRIAL", access:"CREDENTIAL_REQUIRED", evidence:"NOT_CONNECTED" }
]);
export const QUANTIZATION_MODES = Object.freeze(["FP16","BF16","FP8","INT8","INT4","GGUF Q4_K_M","GGUF Q5_K_M","GGUF Q8_0"]);
const paidRoute = route => route.cost.startsWith("PAID") || route.cost.includes("CREDIT");
export function enumerateCombinations(options = {}) {
  const modality = ["image","video","audio"].includes(options.modality) ? options.modality : "video";
  const paid = options.includePaid === true;
  const routeFilter = options.route && !["ALL","AUTO"].includes(options.route) ? options.route : null;
  const precision = options.precision && options.precision !== "ALL" ? options.precision : null;
  const models = MODEL_PROFILES.filter(model => model.modality === modality);
  const routes = COMPUTE_ROUTES.filter(route => (paid || !paidRoute(route)) && (!routeFilter || route.id === routeFilter));
  const modes = precision ? QUANTIZATION_MODES.filter(mode => mode === precision) : [...QUANTIZATION_MODES];
  const combinations = [];
  for (const model of models) for (const source of model.sources) for (const runtime of model.runtimes)
    for (const route of routes) for (const quantization of modes) {
      const key = [model.id,source,runtime,route.id,quantization].join("|");
      combinations.push({ id:key, model:model.name, modelId:model.id, modality, source, runtime,
        compute:route.name, routeId:route.id, costClass:route.cost, quantization,
        modelEvidence:"MODEL_PROFILE_NOT_RUNTIME_VERIFIED", quantizationEvidence:"COMPATIBILITY_NOT_VERIFIED",
        computeEvidence:route.evidence, status:"UNVERIFIED", lockKey:key.toUpperCase().replace(/[^A-Z0-9]+/g,"-") });
    }
  const order = new Map(["kaggle","lightning","toce-node","replicate","runpod","vast","modal","fal"].map((id,i)=>[id,i]));
  combinations.sort((a,b)=>(order.get(a.routeId)-order.get(b.routeId)) || a.model.localeCompare(b.model) ||
    a.source.localeCompare(b.source) || a.runtime.localeCompare(b.runtime) || a.quantization.localeCompare(b.quantization));
  return { modality, total:combinations.length, combinations,
    policy:{providerProbesPerformed:false,jobsDispatched:false,spendAuthorized:false,
      note:"Catalogue permutations only. Runtime compatibility and execution are not implied."} };
}
export function selectCombinationSweep(options = {}) {
  const result=enumerateCombinations(options);
  const limit=Number.isInteger(options.limit)?Math.max(1,Math.min(100,options.limit)):16;
  return {...result,shown:Math.min(limit,result.total),combinations:result.combinations.slice(0,limit),allCombinations:result.combinations};
}

/* Read-only research catalog ingestion. Research leads are never live provider offers. */
export async function loadProviderResearchCatalog() {
  try {
    const response=await fetch("/aquarelle/provider-research-catalog.json",{cache:"no-store",headers:{"Accept":"application/json"}});
    if(!response.ok) return {status:"CATALOG_UNAVAILABLE",catalog:null,reason:"Research catalog returned HTTP "+response.status+"."};
    const catalog=await response.json();
    if(catalog?.schema!=="aquarelle.provider-research-catalog.v1" || !Array.isArray(catalog.candidates) || !Array.isArray(catalog.compute))
      return {status:"CATALOG_SCHEMA_UNKNOWN",catalog:null,reason:"Research catalog schema is not recognized."};
    return {status:"CATALOG_LOADED",catalog,reason:"Static research corpus loaded; entries are not live-verified."};
  } catch(error) {
    return {status:"CATALOG_UNAVAILABLE",catalog:null,reason:"Research catalog could not be loaded: "+error.message};
  }
}
export function rankResearchCandidates(catalog,{modality="video"}={}) {
  if(!catalog || !Array.isArray(catalog.candidates)) return [];
  const matches=modality==="audio"
    ? ["audio","text_to_speech","music_generation","voice_style_transfer"]
    : modality==="image" ? ["image","image_generation"] : ["video","image_to_video","text_to_video","video_to_video","audio_video"];
  return catalog.candidates
    .filter(item=>Array.isArray(item.modality) && item.modality.some(value=>matches.includes(value)))
    .filter(item=>String(item.status||"").startsWith("RESEARCH_CANDIDATE"))
    .sort((a,b)=>(Number(a.priority??99)-Number(b.priority??99)) || String(a.provider).localeCompare(String(b.provider)))
    .map(item=>({...item,evidence:"STATIC_RESEARCH_ONLY",dispatchAllowed:false,spendAuthorized:false}));
}

/* Read-only TOCE registry discovery. Only explicit opt-in + verified + live capacity can be selected. */
function flattenRegistry(value, out=[], depth=0) {
  if(depth>7 || value==null) return out;
  if(Array.isArray(value)){ for(const item of value) flattenRegistry(item,out,depth+1); return out; }
  if(typeof value==="object"){
    out.push(value);
    for(const [key,child] of Object.entries(value)) if(["offers","capacityOffers","providers","entries","nodes","data","results","registry"].includes(key))
      flattenRegistry(child,out,depth+1);
  }
  return out;
}
export async function discoverOptimalComputeRoute({modality="video",minVram=0,includePaid=false}={}) {
  let response;
  try { response=await fetch("/toce/api/registry",{cache:"no-store",headers:{"Accept":"application/json"}}); }
  catch(error){ return {status:"DISCOVERY_UNAVAILABLE",selected:null,reason:"TOCE registry could not be reached: "+error.message}; }
  if(!response.ok) return {status:"DISCOVERY_UNAVAILABLE",selected:null,reason:"TOCE registry returned HTTP "+response.status+"."};
  let payload; try{payload=await response.json();}catch{return {status:"REGISTRY_SCHEMA_UNKNOWN",selected:null,reason:"TOCE registry did not return JSON."};}
  const entries=flattenRegistry(payload);
  const eligible=entries.filter(item=>{
    const state=String(item.status||item.verificationStatus||"").toUpperCase();
    const verified=item.verified===true || item.isVerified===true || state==="VERIFIED";
    const opted=item.optedIn===true || item.ownerOptIn===true || item.explicitOptIn===true;
    const capacity=item.available===true || item.capacityAvailable===true ||
      Number(item.availableSlots||item.capacityAvailableSlots||0)>0;
    const caps=Array.isArray(item.capabilities)?item.capabilities.map(String).join(" ").toLowerCase():String(item.capability||"").toLowerCase();
    const supports=caps.includes(modality) || caps.includes("gpu") || caps.includes("inference");
    const vram=Number(item.vramGB??item.vram_gb??item.gpuMemoryGB??0);
    const cost=Number(item.pricePerSecond??item.price_per_second??item.costPerHour??item.cost_per_hour??-1);
    const explicitlyFree=item.free===true || item.costClass==="FREE" || item.pricing==="FREE" || cost===0;
    return verified && opted && capacity && supports && (!minVram || (vram>0 && vram>=minVram)) &&
      (includePaid || explicitlyFree);
  }).map(item=>({provider:item.providerName||item.provider||item.name||item.id||"Unnamed provider",
    modality, vramGB:Number(item.vramGB??item.vram_gb??item.gpuMemoryGB??0),
    price:item.pricePerSecond??item.price_per_second??item.costPerHour??item.cost_per_hour??0,
    evidence:"TOCE_REGISTRY_VERIFIED_OPT_IN_LIVE_CAPACITY"}));
  eligible.sort((a,b)=>Number(a.price)-Number(b.price)||b.vramGB-a.vramGB);
  return eligible.length
    ? {status:"ELIGIBLE_OFFER_FOUND",selected:eligible[0],candidates:eligible.length,reason:"Selected from verified, opted-in TOCE offers with live capacity."}
    : {status:"NO_ELIGIBLE_OFFER",selected:null,candidates:0,reason:"No registry entry currently proves all required gates: verified identity, explicit opt-in, live capacity, matching capability and an allowed price."};
}
function byId(id){return document.getElementById(id);}
function initCombinationLab(){
  const run=byId("combinationSweepRun"); if(!run||run.dataset.bound==="true")return; run.dataset.bound="true";
  let lastResult=null;
  const status=byId("combinationSweepStatus"),output=byId("combinationSweepResults"),exportButton=byId("combinationSweepExport");
  async function performSweep(){
    const options={modality:byId("combinationModality")?.value||"video",route:byId("combinationRoute")?.value||"AUTO",
      precision:byId("combinationPrecision")?.value||"ALL",includePaid:byId("combinationIncludePaid")?.checked===true,limit:20};
    lastResult=selectCombinationSweep({...options,route:options.route==="AUTO"?"ALL":options.route});
    const vram=Number(byId("combinationVram")?.value||0);
    let discovery=null;
    if(options.route==="AUTO") discovery=await discoverOptimalComputeRoute({modality:options.modality,minVram:vram,includePaid:options.includePaid});
    const researchLoad=await loadProviderResearchCatalog();
    const researchShortlist=rankResearchCandidates(researchLoad.catalog,{modality:options.modality});
    const candidates=discovery?.selected
      ? lastResult.allCombinations.filter(item=>item.routeId==="toce-node")
      : lastResult.allCombinations.filter(item=>item.routeId!=="public-spaces");
    if(status) status.textContent=(options.route==="AUTO"
      ? "JARVISER discovery: "+discovery.status+". "+discovery.reason
      : "Catalogue sweep: "+lastResult.total+" mathematical candidates. Selected route is not provider-verified.")+" Research corpus: "+researchLoad.status+"; "+researchShortlist.length+" "+options.modality+" research leads (not live offers). No job was dispatched and no spending occurred.";
    if(output){
      output.replaceChildren();
      const info=document.createElement("div");info.className="notice";
      info.textContent=(options.route==="AUTO"?(discovery?.selected?"Eligible TOCE offer: "+discovery.selected.provider+" · "+discovery.selected.vramGB+" GB VRAM":"No verified eligible route found. JARVISER will not pretend a provider is available."):"Manual route filter. Provider status remains UNVERIFIED.")+" Research leads: "+(researchShortlist.length?researchShortlist.slice(0,4).map(item=>item.provider+" / "+item.id).join("; "):"none")+". These are static research leads, not available compute offers.";
      output.append(info);
      for(const item of lastResult.combinations.slice(0,20)){
        const card=document.createElement("article");card.className="combination-row";
        const title=document.createElement("strong");title.textContent=item.model+" · "+item.quantization;
        const detail=document.createElement("small");detail.textContent=item.source+" → "+item.runtime+" → "+item.compute;
        const state=document.createElement("span");state.className="tag off";state.textContent="UNVERIFIED";
        const key=document.createElement("code");key.textContent=item.lockKey;card.append(title,detail,state,key);output.append(card);
      }
    }
    lastResult.discovery=discovery;
    lastResult.research={status:researchLoad.status,reason:researchLoad.reason,shortlist:researchShortlist};
    if(exportButton)exportButton.disabled=!lastResult.total;
  }
  run.addEventListener("click",performSweep);
  for(const id of ["combinationModality","combinationRoute","combinationPrecision","combinationVram","combinationIncludePaid"])byId(id)?.addEventListener("change",performSweep);
  performSweep();
  exportButton?.addEventListener("click",()=>{
    if(!lastResult)return;
    const payload={schema:"aquarelle.generation-combination-sweep.v2",createdAt:new Date().toISOString(),...lastResult,combinations:lastResult.allCombinations};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),anchor=document.createElement("a");
    anchor.href=url;anchor.download="aquarelle-combination-sweep.json";anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
}
if(typeof document!=="undefined"){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initCombinationLab,{once:true});else initCombinationLab();}
