/* MAGOLAMAQ AI Character Extraction Engine v0.1
 * Front-end adapter for a real segmentation service. No local/fake segmentation.
 * API contract: GET {base}/health -> {status:"ok",modelLoaded:true,model:"..."}
 * POST {base}/segment multipart/form-data: image=<file>, task=foreground
 * JSON response: {status:"ok", model, foreground:{dataUrl|url}, mask:{dataUrl|url}, background:{dataUrl|url}?}
 */
(() => {
  "use strict";
  const desk=document.querySelector(".mvd-view");
  if(!desk || desk.querySelector("#mce-panel")) return;
  const panel=document.createElement("section");
  panel.id="mce-panel";
  panel.className="mvd-panel mce-panel";
  panel.innerHTML=`
    <div class="mvd-panel-head"><div><span class="section-kicker">05 / AI VISION & OBJECT ISOLATION</span><h3>AI Character Extraction Engine</h3></div><span class="mvd-mini-state" id="mce-state">MODEL NOT CONNECTED</span></div>
    <p class="mvd-note">Separate a character from its environment with a connected segmentation model. This panel does not draw a pretend mask: it requires a real inference API and reports the returned model status.</p>
    <div class="mce-config">
      <label>SEGMENTATION API BASE URL<input id="mce-endpoint" type="url" placeholder="https://your-segmentation-worker.example.com" autocomplete="url"></label>
      <div class="mce-buttons"><button type="button" class="secondary" id="mce-health">CHECK MODEL CONNECTION</button><button type="button" class="primary" id="mce-run" disabled>DETECT & EXTRACT CHARACTER</button></div>
    </div>
    <div class="mce-health" id="mce-health-state">AI MODEL NOT CONNECTED · NO INFERENCE HAS RUN</div>
    <div class="mce-source" id="mce-source">WAITING FOR IMAGE IN AI VIDEO DESK</div>
    <div class="mce-results">
      <article><b>01 / FOREGROUND CHARACTER</b><div class="mce-image" id="mce-foreground">No extracted character</div><a id="mce-foreground-download" hidden download="character-foreground.png">DOWNLOAD TRANSPARENT PNG</a></article>
      <article><b>02 / SEGMENTATION MASK</b><div class="mce-image" id="mce-mask">No segmentation mask</div><a id="mce-mask-download" hidden download="character-mask.png">DOWNLOAD MASK PNG</a></article>
      <article><b>03 / BACKGROUND PLATE</b><div class="mce-image" id="mce-background">Background reconstruction not returned</div><a id="mce-background-download" hidden download="background-plate.png">DOWNLOAD BACKGROUND PNG</a></article>
    </div>
    <details class="mce-contract"><summary>INTEGRATION CONTRACT · WORKER API</summary><pre>GET /health
{ "status":"ok", "modelLoaded":true, "model":"model-name" }

POST /segment (multipart/form-data)
image = uploaded PNG/JPG/WEBP
task = foreground

{
  "status":"ok",
  "model":"model-name",
  "foreground":{"dataUrl":"data:image/png;base64,..."},
  "mask":{"dataUrl":"data:image/png;base64,..."},
  "background":{"dataUrl":"data:image/png;base64,..."}
}

foreground must be a transparent PNG. background is optional and must be an inpainted/reconstructed plate, not simply the original image.</pre></details>
    <p class="mvd-note">A healthy endpoint is not proof of successful extraction. The model must be loaded, the segmentation request must return real image artifacts, and the browser must decode them before this module reports extraction complete. Background reconstruction is a separate model capability and may be absent.</p>`;
  const puppet=desk.querySelector("#mcr-panel")||desk.querySelector(".mvd-output-panel");
  const composer=desk.querySelector("#mcp-panel");
  (composer||puppet||desk.querySelector(".mvd-output-panel")).after(panel);
  const $=id=>panel.querySelector("#"+id);
  let sourceFile=null, modelReady=false, busy=false;
  const dataSource=()=>desk.querySelector("#mvd-file")?.files?.[0]||null;
  const endpoint=()=>String($("mce-endpoint").value||"").trim().replace(/\\/+$/,"");
  const setStatus=(state,msg)=>{$("mce-state").textContent=state;$("mce-health-state").textContent=msg;};
  const resetArtifacts=()=>["foreground","mask","background"].forEach(k=>{$("mce-"+k).textContent=k==="background"?"Background reconstruction not returned":"No "+(k==="foreground"?"extracted character":"segmentation mask");$("mce-"+k+"-download").hidden=true;$("mce-"+k+"-download").removeAttribute("href");});
  function syncSource(){
    sourceFile=dataSource();
    $("mce-source").textContent=sourceFile?"SOURCE READY · "+sourceFile.name+" · "+(sourceFile.size/1048576).toFixed(2)+" MB":"WAITING FOR IMAGE IN AI VIDEO DESK";
    $("mce-run").disabled=!sourceFile||!modelReady||busy;
    if(!sourceFile) resetArtifacts();
  }
  async function imageUrl(item){
    if(!item) return null;
    if(typeof item==="string") return item;
    return item.dataUrl||item.url||null;
  }
  async function renderArtifact(key,item,downloadName){
    const url=await imageUrl(item);
    if(!url) return false;
    const img=new Image();img.alt=key+" segmentation output";
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error("Could not decode "+key+" image returned by worker."));img.src=url;});
    $("mce-"+key).replaceChildren(img);
    const a=$("mce-"+key+"-download");a.href=url;a.download=downloadName;a.hidden=false;
    return true;
  }
  $("mce-health").addEventListener("click",async()=>{
    const base=endpoint();modelReady=false;syncSource();
    if(!base){setStatus("MODEL NOT CONNECTED","Enter the segmentation worker base URL. No request was sent.");return;}
    setStatus("CHECKING CONNECTION","Calling "+base+"/health …");
    try{
      const response=await fetch(base+"/health",{method:"GET",headers:{Accept:"application/json"}});
      if(!response.ok) throw new Error("Health endpoint returned HTTP "+response.status);
      const data=await response.json();
      if(data.status!=="ok"||data.modelLoaded!==true) throw new Error("Endpoint responded, but status is not ok or modelLoaded is not true.");
      modelReady=true;setStatus("MODEL READY","CONNECTED · MODEL LOADED · "+(data.model||"MODEL NAME NOT REPORTED"));
    }catch(error){modelReady=false;setStatus("MODEL NOT READY","CONNECTION / HEALTH CHECK FAILED · "+error.message);}
    syncSource();
  });
  $("mce-run").addEventListener("click",async()=>{
    sourceFile=dataSource();if(!sourceFile||!modelReady||busy)return;
    busy=true;$("mce-run").disabled=true;setStatus("INFERENCE RUNNING","Uploading source image to the connected segmentation worker. Waiting for real inference response…");resetArtifacts();
    try{
      const form=new FormData();form.append("image",sourceFile,sourceFile.name);form.append("task","foreground");
      const response=await fetch(endpoint()+"/segment",{method:"POST",body:form});
      if(!response.ok) throw new Error("Segmentation endpoint returned HTTP "+response.status);
      const data=await response.json();
      if(data.status!=="ok") throw new Error(data.error||"Worker did not confirm successful segmentation.");
      const hasForeground=await renderArtifact("foreground",data.foreground,"character-foreground.png");
      const hasMask=await renderArtifact("mask",data.mask,"character-mask.png");
      let hasBackground=false;
      if(data.background) hasBackground=await renderArtifact("background",data.background,"background-plate.png");
      if(!hasForeground||!hasMask) throw new Error("Worker response is missing a decodable foreground PNG or mask PNG.");
      setStatus("EXTRACTION VERIFIED","INFERENCE RESPONSE RECEIVED · "+(data.model||"MODEL NOT IDENTIFIED")+" · FOREGROUND + MASK DECODED"+(hasBackground?" · BACKGROUND PLATE DECODED":" · BACKGROUND NOT RECONSTRUCTED"));
      window.dispatchEvent(new CustomEvent("magolamaq:character-extracted",{detail:{model:data.model||null,backgroundAvailable:hasBackground}}));
    }catch(error){setStatus("EXTRACTION FAILED","NO VERIFIED EXTRACTION · "+error.message);}
    finally{busy=false;syncSource();}
  });
  desk.querySelector("#mvd-file")?.addEventListener("change",()=>{modelReady=false;syncSource();setStatus("MODEL CHECK REQUIRED","New source image selected. Check the worker connection before running inference.");});
  desk.querySelector("#mvd-remove-image")?.addEventListener("click",()=>{modelReady=false;syncSource();setStatus("SOURCE REMOVED","AI MODEL CONNECTION NOT VERIFIED FOR CURRENT SESSION.");});
  $("mce-endpoint").addEventListener("input",()=>{modelReady=false;syncSource();$("mce-state").textContent="MODEL NOT CHECKED";});
  syncSource();
})();