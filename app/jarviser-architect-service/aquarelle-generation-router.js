import express from "express";
import crypto from "node:crypto";
import { Readable } from "node:stream";

const jobs = new Map();
const recentRequests = new Map();
const MAX_JOBS = 80;
const MAX_PROMPT = 8000;
const MAX_OUTPUT_BYTES = 200 * 1024 * 1024;
const OUTPUT_HOST = /(^|\\.)replicate\\.delivery$/i;
const clean = (v, n = 200) => typeof v === "string" ? v.trim().slice(0, n) : "";
const safeModel = v => /^[a-z0-9][a-z0-9-]*\\/[a-z0-9][a-z0-9._-]*$/i.test(v || "");
const modelFor = kind => clean(kind === "image" ? process.env.AQUARELLE_IMAGE_MODEL : process.env.AQUARELLE_VIDEO_MODEL, 160);
const token = () => process.env.AQUARELLE_REPLICATE_API_TOKEN || "";
const gate = () => process.env.AQUARELLE_GENERATION_ACCESS_TOKEN || "";
const safeEqual = (a, b) => { const x=Buffer.from(String(a||"")), y=Buffer.from(String(b||"")); return x.length===y.length && x.length>0 && crypto.timingSafeEqual(x,y); };
const outputUrl = output => {
  const v = Array.isArray(output) ? output[0] : output;
  const raw = typeof v === "string" ? v : v && typeof v.url === "string" ? v.url : "";
  try { const u=new URL(raw); return u.protocol==="https:" && OUTPUT_HOST.test(u.hostname) ? u.toString() : ""; } catch { return ""; }
};
const publicJob = j => ({ id:j.id, modality:j.modality, model:j.model, status:j.status, providerStatus:j.providerStatus, prompt:j.prompt, createdAt:j.createdAt, updatedAt:j.updatedAt, outputUrl:j.outputUrl, error:j.error, downloadPath:j.status==="COMPLETED"?"/api/aquarelle/generation/jobs/"+j.id+"/download":null });

function snapshot() {
  const provider=Boolean(token()), access=Boolean(gate()), imageModel=modelFor("image"), videoModel=modelFor("video");
  return {
    provider:"Replicate", providerConfigured:provider, accessGateConfigured:access,
    image:{available:provider&&access&&safeModel(imageModel),model:safeModel(imageModel)?imageModel:null},
    video:{available:provider&&access&&safeModel(videoModel),model:safeModel(videoModel)?videoModel:null},
    execution:"REMOTE_PROVIDER", storage:"BROWSER_LOCAL_AFTER_IMPORT", queue:"REQUEST_POLLED_IN_MEMORY",
    note:"No job runs until the studio access token is supplied and the creator approves external processing for each request."
  };
}
function authorize(req,res,next) {
  const supplied=String(req.get("authorization")||"").replace(/^Bearer\\s+/i,"");
  if(!gate()||!safeEqual(supplied,gate())) return res.status(401).json({error:"Generation access is not authorized. Check the studio access token in Render and this browser session."});
  next();
}
function rateLimit(req,res,next) {
  const now=Date.now(), key=req.ip||req.socket.remoteAddress||"unknown", recent=(recentRequests.get(key)||[]).filter(t=>now-t<900000);
  if(recent.length>=3) return res.status(429).json({error:"Generation limit reached for this connection. Try again later."});
  recent.push(now); recentRequests.set(key,recent); next();
}
async function providerRequest(url,options={}) {
  const response=await fetch(url,{...options,signal:AbortSignal.timeout(25000),headers:{Authorization:"Bearer "+token(),...(options.headers||{})}});
  const body=await response.json().catch(()=>({}));
  if(!response.ok) { const error=new Error("Replicate returned HTTP "+response.status+": "+clean(body.detail||body.error||body.title||"Provider request failed",500)); error.status=response.status; throw error; }
  return body;
}
async function poll(job) {
  const data=await providerRequest("https://api.replicate.com/v1/predictions/"+encodeURIComponent(job.providerId));
  job.providerStatus=clean(data.status,40)||"unknown"; job.updatedAt=new Date().toISOString();
  if(["succeeded","failed","canceled"].includes(job.providerStatus)) {
    job.status=job.providerStatus==="succeeded"?"COMPLETED":job.providerStatus==="canceled"?"CANCELLED":"FAILED";
    job.outputUrl=job.providerStatus==="succeeded"?outputUrl(data.output):"";
    job.error=job.providerStatus==="failed"?clean(data.error||"Provider generation failed",500):"";
    if(job.providerStatus==="succeeded"&&!job.outputUrl) { job.status="FAILED"; job.error="Provider completed but returned an unsupported output URL or format."; }
  } else job.status="RUNNING";
  return job;
}
async function fetchOutput(url) {
  let current=url;
  for(let i=0;i<4;i++) {
    const parsed=new URL(current);
    if(parsed.protocol!=="https:"||!OUTPUT_HOST.test(parsed.hostname)) throw new Error("Output host is not allowed.");
    const response=await fetch(current,{redirect:"manual",signal:AbortSignal.timeout(60000)});
    if(response.status>=300&&response.status<400) { const location=response.headers.get("location"); if(!location) throw new Error("Output redirect has no destination."); current=new URL(location,current).toString(); continue; }
    if(!response.ok||!response.body) throw new Error("Could not retrieve the generated output.");
    if(Number(response.headers.get("content-length")||0)>MAX_OUTPUT_BYTES) throw new Error("Generated output exceeds the 200 MB import limit.");
    const type=String(response.headers.get("content-type")||"").split(";")[0].toLowerCase();
    if(!/^(image|video)\\//.test(type)) throw new Error("Provider returned an unsupported media type.");
    return {response,type};
  }
  throw new Error("Provider output redirected too many times.");
}
export function createAquarelleGenerationRouter() {
  const router=express.Router();
  router.get("/status",(_req,res)=>res.json(snapshot()));
  router.post("/jobs",authorize,rateLimit,async(req,res)=>{
    try {
      const modality=req.body?.modality==="image"||req.body?.modality==="video"?req.body.modality:"";
      const prompt=clean(req.body?.prompt,MAX_PROMPT);
      if(!modality) return res.status(400).json({error:"Choose image or video generation."});
      if(prompt.length<8) return res.status(400).json({error:"Enter a prompt of at least 8 characters."});
      if(req.body?.approveExternalProcessing!==true) return res.status(400).json({error:"Explicit approval for external provider processing is required."});
      const model=modelFor(modality);
      if(!token()||!safeModel(model)||!gate()) return res.status(503).json({error:"The selected generation engine is not configured on Render.",availability:snapshot()});
      if(jobs.size>=MAX_JOBS) { for(const [id,j] of jobs) if(Date.now()-Date.parse(j.createdAt)>21600000) jobs.delete(id); if(jobs.size>=MAX_JOBS) return res.status(503).json({error:"The in-memory job ledger is full. Wait for older records to expire."}); }
      let extra={};
      const raw=modality==="image"?process.env.AQUARELLE_IMAGE_INPUT_JSON:process.env.AQUARELLE_VIDEO_INPUT_JSON;
      if(raw) { extra=JSON.parse(raw); if(!extra||typeof extra!=="object"||Array.isArray(extra)) throw new Error("Model input configuration must be a JSON object."); }
      const input={...extra,prompt};
      const aspect=clean(req.body?.aspectRatio,12);
      if(/^(1:1|16:9|9:16|4:3|3:2)$/.test(aspect)) input.aspect_ratio=aspect;
      if(modality==="video"&&[5,10].includes(Number(req.body?.duration))) input.duration=Number(req.body.duration);
      const prediction=await providerRequest("https://api.replicate.com/v1/models/"+model+"/predictions",{method:"POST",headers:{"Content-Type":"application/json",Prefer:"wait=1"},body:JSON.stringify({input})});
      if(!prediction.id) return res.status(502).json({error:"Provider did not return a prediction ID."});
      const job={id:crypto.randomUUID(),modality,model,providerId:String(prediction.id),providerStatus:clean(prediction.status,40)||"starting",status:"QUEUED",prompt,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),outputUrl:"",error:""};
      jobs.set(job.id,job);
      if(["succeeded","failed","canceled"].includes(job.providerStatus)) { if(job.providerStatus==="succeeded") await poll(job); else {job.status=job.providerStatus==="canceled"?"CANCELLED":"FAILED";job.error=clean(prediction.error||"Provider rejected the request.",500);} }
      res.status(202).json({job:publicJob(job)});
    } catch(error) { res.status(error.status===429?429:502).json({error:clean(error.message,700)||"Generation provider request failed."}); }
  });
  router.get("/jobs/:id",authorize,async(req,res)=>{
    const job=jobs.get(req.params.id);
    if(!job) return res.status(404).json({error:"Job not found in this service process. A Render restart may have cleared the temporary job ledger."});
    try { if(!["COMPLETED","FAILED","CANCELLED"].includes(job.status)) await poll(job); res.json({job:publicJob(job)}); }
    catch(error) { res.status(502).json({error:clean(error.message,500),job:publicJob(job)}); }
  });
  router.get("/jobs/:id/download",authorize,async(req,res)=>{
    const job=jobs.get(req.params.id);
    if(!job) return res.status(404).json({error:"Job not found in this service process."});
    if(job.status!=="COMPLETED"||!job.outputUrl) return res.status(409).json({error:"A completed output is not available."});
    try {
      const {response,type}=await fetchOutput(job.outputUrl);
      const ext=type==="image/png"?"png":type==="image/jpeg"?"jpg":type==="image/webp"?"webp":type==="video/mp4"?"mp4":type==="video/webm"?"webm":job.modality==="image"?"img":"video";
      res.setHeader("Content-Type",type); res.setHeader("Content-Disposition","attachment; filename=aquarelle-"+job.modality+"-"+job.id.slice(0,8)+"."+ext); res.setHeader("Cache-Control","no-store");
      Readable.fromWeb(response.body).pipe(res);
    } catch(error) { res.status(502).json({error:clean(error.message,500)}); }
  });
  return router;
}
