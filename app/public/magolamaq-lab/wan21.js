/* MAGOLAMAQ WAN 2.1 Fast · Hugging Face ZeroGPU I2V adapter.
 * Model: Wan-AI/Wan2.1-I2V-14B-480P-Diffusers + CausVid LoRA.
 * External image processing is gated per generation. HF token stays in memory only.
 */
(() => {
  "use strict";
  const SPACE = "multimodalart/wan2-1-fast";
  const SPACE_URL = "https://huggingface.co/spaces/" + SPACE;
  const FILE_BASE = "https://multimodalart-wan2-1-fast.hf.space";
  const CDN = "https://cdn.jsdelivr.net/npm/@gradio/client/dist/index.min.js";
  let Client = null, handle_file = null, clientPromise = null, busy = false, connected = false, hfToken = "";

  const style = document.createElement("style");
  style.textContent = `
    .mvd-wan21-panel{display:none}
    .mvd-wan21-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:14px 0}
    .mvd-wan21-grid label{display:grid;gap:6px;color:#9daeb9;font:10px Inter,system-ui;letter-spacing:.07em}
    .mvd-wan21-grid input,.mvd-wan21-grid select{width:100%;min-width:0;padding:10px;border:1px solid #45616a;border-radius:5px;background:#080e12;color:#edf1f5}
    .mvd-wan21-token{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end}
    .mvd-wan21-token input{width:100%;min-width:0;padding:11px;border:1px solid #45616a;border-radius:5px;background:#080e12;color:#edf1f5}
    .mvd-wan21-consent{display:flex;align-items:flex-start;gap:9px;padding:12px;border:1px solid #775c37;background:#251d12;color:#f0d7a8;font:12px/1.5 Inter,system-ui}
    .mvd-wan21-consent input{margin-top:3px;flex:0 0 auto}
    .mvd-wan21-status{padding:12px;margin-top:12px;border:1px solid #40505d;background:#0a1118;color:#c1d4e0;font:11px/1.55 'JetBrains Mono',monospace;overflow-wrap:anywhere}
    .mvd-wan21-status[data-state="ok"]{border-color:#2d806b;color:#9de0c8}
    .mvd-wan21-status[data-state="error"]{border-color:#98534b;color:#ffb8aa}
    .mvd-wan21-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;align-items:center}
    .mvd-wan21-actions a{color:#9ce7f2;font-weight:700}
    .mvd-wan21-output{width:100%;max-height:440px;background:#05080b;object-fit:contain;margin-top:12px}
    .mvd-wan21-note{color:#9aaab5;font:11px/1.6 Inter,system-ui}
    @media(max-width:700px){.mvd-wan21-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.mvd-wan21-token{grid-template-columns:1fr}}
  `;
  document.head.append(style);

  const status = (el, message, state="") => { el.textContent=message; el.dataset.state=state; };

  async function loadClient() {
    if (Client && handle_file) return {Client,handle_file};
    if (!clientPromise) clientPromise = import(CDN).then(mod => {
      if (!mod.Client || !mod.handle_file) throw new Error("Gradio client library did not expose Client/handle_file.");
      Client=mod.Client; handle_file=mod.handle_file; return {Client,handle_file};
    });
    return clientPromise;
  }

  async function connectSpace(token) {
    const {Client:C}=await loadClient();
    const app=await C.connect(SPACE,{hf_token:token});
    const api=await app.view_api();
    const endpoints=api?.named_endpoints||{};
    const endpoint=endpoints["/generate_video"]||endpoints["generate_video"];
    if(!endpoint) throw new Error("The live Space API does not expose /generate_video.");
    return {app,endpoint};
  }

  function fileUrl(output) {
    if(typeof output==="string") {
      if(/^https?:\/\//i.test(output)) return output;
      if(output.startsWith("/")) return FILE_BASE+output;
      return FILE_BASE+"/gradio_api/file="+encodeURIComponent(output);
    }
    const candidate=output?.url||output?.video?.url||output?.path||output?.video?.path||output?.video;
    if(typeof candidate==="string") return fileUrl(candidate);
    return "";
  }

  function outputDimensions(file) {
    const image=document.createElement("img");
    const url=URL.createObjectURL(file);
    return new Promise((resolve,reject)=>{
      image.onload=()=>{
        const area=480*832, ratio=image.naturalHeight/image.naturalWidth, mod=32;
        let height=Math.max(128,Math.floor(Math.sqrt(area*ratio)/mod)*mod);
        let width=Math.max(128,Math.floor(Math.sqrt(area/ratio)/mod)*mod);
        height=Math.min(896,height);width=Math.min(896,width);
        URL.revokeObjectURL(url);resolve({height,width});
      };
      image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Could not read source image dimensions."));};
      image.src=url;
    });
  }

  async function watermarkVideo(sourceUrl) {
    if(!window.MediaRecorder) throw new Error("MediaRecorder is unavailable; refusing an unwatermarked export.");
    const video=document.createElement("video");
    video.crossOrigin="anonymous";video.muted=false;video.playsInline=true;video.preload="auto";video.src=sourceUrl;
    await new Promise((resolve,reject)=>{video.onloadedmetadata=resolve;video.onerror=()=>reject(new Error("Could not load provider video for watermarking (CORS/media error)."));});
    if(!video.videoWidth||!video.videoHeight) throw new Error("Provider video dimensions are unavailable.");
    const canvas=document.createElement("canvas");canvas.width=video.videoWidth;canvas.height=video.videoHeight;
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Watermark canvas is unavailable.");
    const stream=canvas.captureStream(24), media=video.captureStream?.();
    if(media) media.getAudioTracks().forEach(track=>stream.addTrack(track));
    const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(type=>MediaRecorder.isTypeSupported(type));
    if(!mime)throw new Error("No supported watermarked video format is available.");
    const chunks=[],recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:5000000});
    let frameId=0,drawError=null;
    const draw=()=>{
      if(recorder.state!=="recording")return;
      try{
        ctx.drawImage(video,0,0,canvas.width,canvas.height);
        const label="TRAMPILLERA MEDIA",pad=Math.max(10,Math.round(canvas.width*.012)),font=Math.max(14,Math.round(canvas.width*.018));
        ctx.save();ctx.font="700 "+font+"px Inter,Arial,sans-serif";ctx.textBaseline="middle";
        const w=ctx.measureText(label).width,h=Math.round(font*1.8),x=canvas.width-w-pad*2-pad,y=canvas.height-h-pad;
        ctx.fillStyle="rgba(5,9,14,.72)";ctx.fillRect(x,y,w+pad*2,h);
        ctx.fillStyle="#fff";ctx.fillText(label,x+pad,y+h/2);ctx.restore();
      }catch(error){drawError=error;try{recorder.stop();}catch{}return;}
      frameId=requestAnimationFrame(draw);
    };
    const finished=new Promise((resolve,reject)=>{
      recorder.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
      recorder.onerror=e=>reject(e.error||new Error("Watermark recording failed."));
      recorder.onstop=()=>drawError?reject(new Error("Watermark could not be embedded: "+drawError.message)):resolve();
    });
    try{
      recorder.start(250);await video.play();draw();
      await new Promise((resolve,reject)=>{video.onended=resolve;video.onerror=()=>reject(new Error("Provider video playback failed during watermarking."));});
      if(recorder.state!=="inactive")recorder.stop();
      await finished;
      const blob=new Blob(chunks,{type:mime});
      if(!blob.size)throw new Error("Watermark export is empty.");
      return blob;
    }finally{
      cancelAnimationFrame(frameId);
      stream.getTracks().forEach(t=>t.stop());
      media?.getTracks().forEach(t=>t.stop());
    }
  }

  function init() {
    const desk=document.getElementById("magolamaq-video-desk");
    if(!desk||desk.dataset.wan21Ready==="true")return;
    desk.dataset.wan21Ready="true";
    const anchor=desk.querySelector(".mvd-wan-panel");
    if(!anchor)return;

    const panel=document.createElement("section");
    panel.className="mvd-panel mvd-wan21-panel";
    panel.hidden=true;
    panel.innerHTML=`
      <div class="mvd-panel-head"><div><span class="section-kicker">HUGGING FACE ZERO GPU · WAN 2.1</span><h3>Wan 2.1 Fast · CausVid · Image-to-Video</h3></div><span class="mvd-mini-state" id="mvd-wan21-state">NOT CHECKED</span></div>
      <p class="mvd-wan21-note">Verified source code identifies Wan-AI/Wan2.1-I2V-14B-480P-Diffusers with CausVid LoRA. The public Space currently reports Running on Zero. It produces short 480p I2V clips at 24 fps; the provider's live API, quota and queue must still be checked from this studio.</p>
      <div class="mvd-wan21-token">
        <label class="mvd-label" for="mvd-wan21-token">HUGGING FACE ACCESS TOKEN · READ SCOPE</label>
        <input id="mvd-wan21-token" type="password" autocomplete="off" spellcheck="false" placeholder="hf_… · used in memory only">
        <a href="https://huggingface.co/settings/tokens" target="_blank" rel="noopener noreferrer">CREATE / VIEW TOKEN ↗</a>
      </div>
      <div class="mvd-wan21-actions">
        <button class="secondary" id="mvd-wan21-check" type="button">CHECK WAN 2.1 SPACE API</button>
        <a href="${SPACE_URL}" target="_blank" rel="noopener noreferrer">OPEN ORIGINAL WAN 2.1 SPACE ↗</a>
      </div>
      <div class="mvd-wan21-grid">
        <label>DURATION · SECONDS<input id="mvd-wan21-duration" type="number" min="0.4" max="3.3" step="0.1" value="2"></label>
        <label>INFERENCE STEPS<select id="mvd-wan21-steps"><option value="4" selected>4 · FAST</option><option value="6">6 · BALANCED</option><option value="8">8 · QUALITY</option></select></label>
        <label>GUIDANCE<input id="mvd-wan21-guidance" type="number" min="0" max="20" step="0.5" value="1"></label>
        <label>SEED<input id="mvd-wan21-seed" type="number" min="0" max="2147483647" value="42"></label>
        <label>RANDOM SEED<select id="mvd-wan21-random"><option value="true" selected>YES</option><option value="false">NO · FIXED SEED</option></select></label>
      </div>
      <label class="mvd-wan21-consent"><input id="mvd-wan21-consent" type="checkbox"><span><b>I approve external processing for this generation.</b><br>The selected source image and scene prompt will be uploaded to the public Hugging Face Space. Do not use confidential or sensitive images. This approval applies to this generation only.</span></label>
      <div class="mvd-wan21-actions">
        <button class="primary" id="mvd-wan21-generate" type="button" disabled>▶ GENERATE WITH WAN 2.1 FAST</button>
        <a href="${SPACE_URL}" target="_blank" rel="noopener noreferrer">SPACE STATUS / FALLBACK ↗</a>
      </div>
      <div class="mvd-wan21-status" id="mvd-wan21-detail">Not connected. API check sends no image or prompt. HF token is not stored in browser storage.</div>
      <div id="mvd-wan21-result"></div>
    `;
    anchor.insertAdjacentElement("afterend",panel);
    const $=id=>panel.querySelector("#"+id);
    const modelSelect=desk.querySelector("#mvd-model");
    const setVisible=()=>{
      const visible=modelSelect?.value==="wan-2.1-fast";
      panel.hidden=!visible;panel.style.display=visible?"block":"none";
    };
    modelSelect?.addEventListener("change",setVisible);
    $("mvd-wan21-consent").addEventListener("change",()=>{$("mvd-wan21-generate").disabled=!(connected&&$("mvd-wan21-consent").checked);});
    $("mvd-wan21-token").addEventListener("input",()=>{connected=false;hfToken="";$("mvd-wan21-generate").disabled=true;status($("mvd-wan21-state"),"TOKEN CHANGED · RECHECK REQUIRED");status($("mvd-wan21-detail"),"Token remains in memory only. Run API check again; no media is sent.");});
    setVisible();

    $("mvd-wan21-check").addEventListener("click",async()=>{
      const token=$("mvd-wan21-token").value.trim();
      if(!token){status($("mvd-wan21-detail"),"HF TOKEN REQUIRED · NO PROVIDER REQUEST SENT","error");return;}
      const btn=$("mvd-wan21-check");btn.disabled=true;connected=false;hfToken=token;
      status($("mvd-wan21-state"),"CHECKING API…");
      status($("mvd-wan21-detail"),"CONNECTING TO WAN 2.1 SPACE · API SCHEMA ONLY · NO IMAGE OR PROMPT UPLOAD");
      try{
        const {endpoint}=await connectSpace(token);
        const count=endpoint.parameters?.length;
        if(Number.isFinite(count)&&count!==10)throw new Error("Unexpected /generate_video input count: "+count+" (expected 10).");
        connected=true;
        status($("mvd-wan21-state"),"API VERIFIED","ok");
        status($("mvd-wan21-detail"),"WAN 2.1 SPACE API RESPONDS · /generate_video FOUND · "+(count??"INPUT COUNT NOT EXPOSED")+" INPUTS · NO IMAGE OR PROMPT SENT","ok");
        desk.querySelector("#mvd-job-state").textContent="WAN 2.1 FAST API VERIFIED · READY FOR ONE-TIME IMAGE UPLOAD CONSENT";
        $("mvd-wan21-generate").disabled=!$("mvd-wan21-consent").checked;
      }catch(error){
        connected=false;
        status($("mvd-wan21-state"),"API UNVERIFIED","error");
        status($("mvd-wan21-detail"),"API CHECK FAILED · "+(error?.message||String(error))+" · Verify token read access, Space status and ZeroGPU quota.","error");
        desk.querySelector("#mvd-job-state").textContent="WAN 2.1 API NOT VERIFIED · NO IMAGE UPLOADED";
        $("mvd-wan21-generate").disabled=true;
      }finally{btn.disabled=false;}
    });

    $("mvd-wan21-generate").addEventListener("click",async()=>{
      if(busy)return;
      if(!connected||!hfToken){status($("mvd-wan21-detail"),"CHECK THE WAN 2.1 API AND TOKEN FIRST · NO IMAGE UPLOADED","error");return;}
      if(!$("mvd-wan21-consent").checked){status($("mvd-wan21-detail"),"CHECK THE EXTERNAL PROCESSING CONSENT BOX BEFORE GENERATION","error");return;}
      const file=desk.querySelector("#mvd-file")?.files?.[0];
      const prompt=desk.querySelector("#mvd-prompt")?.value?.trim()||"";
      const mode=desk.querySelector("#mvd-mode")?.value;
      if(mode!=="image-to-video"){status($("mvd-wan21-detail"),"WAN 2.1 FAST IS IMAGE-TO-VIDEO ONLY · SELECT IMAGE-TO-VIDEO MODE","error");return;}
      if(!file){status($("mvd-wan21-detail"),"SELECT A SOURCE IMAGE IN THE SOURCE MEDIA PANEL FIRST","error");return;}
      if(!prompt){status($("mvd-wan21-detail"),"WRITE A SCENE PROMPT FIRST","error");return;}
      if(file.size>8*1024*1024){status($("mvd-wan21-detail"),"IMAGE TOO LARGE · MAXIMUM 8 MB IN THIS STUDIO ROUTE","error");return;}
      const duration=Number($("mvd-wan21-duration").value),steps=Number($("mvd-wan21-steps").value),guidance=Number($("mvd-wan21-guidance").value),seed=Number($("mvd-wan21-seed").value);
      if(!Number.isFinite(duration)||duration<0.4||duration>3.3){status($("mvd-wan21-detail"),"DURATION MUST BE 0.4–3.3 SECONDS FOR THE 8–81 FRAME SPACE LIMIT","error");return;}
      if(!Number.isInteger(seed)||seed<0||seed>2147483647){status($("mvd-wan21-detail"),"SEED MUST BE AN INTEGER FROM 0 TO 2147483647","error");return;}
      if(!window.confirm("WAN 2.1 Fast runs on an external Hugging Face ZeroGPU Space. Upload the selected image and scene prompt for this one generation?")) {
        status($("mvd-wan21-detail"),"EXTERNAL UPLOAD NOT AUTHORIZED · NO IMAGE OR PROMPT SENT");
        desk.querySelector("#mvd-job-state").textContent="WAN 2.1 · CANCELLED · NO IMAGE UPLOADED";
        return;
      }
      busy=true;$("mvd-wan21-generate").disabled=true;$("mvd-wan21-consent").checked=false;
      status($("mvd-wan21-state"),"SUBMITTING…");
      status($("mvd-wan21-detail"),"ONE-TIME CONSENT CONFIRMED · UPLOADING IMAGE TO HUGGING FACE ZERO GPU");
      desk.querySelector("#mvd-job-state").textContent="WAN 2.1 FAST · EXTERNAL PROCESSING AUTHORIZED · SUBMITTING";
      desk.querySelector("#mvd-progress-title").textContent="WAN 2.1 FAST · SUBMITTING";
      desk.querySelector("#mvd-progress-detail").textContent="Waiting for the provider queue and GPU reservation.";
      try{
        const {Client:C,handle_file:handle}=await loadClient();
        const app=await C.connect(SPACE,{hf_token:hfToken});
        const {height,width}=await outputDimensions(file);
        const payload=[
          handle(file),prompt,height,width,
          desk.querySelector("#mvd-negative")?.value?.trim()||"",
          duration,guidance,steps,seed,$("mvd-wan21-random").value==="true"
        ];
        const result=await app.predict("/generate_video",payload);
        const videoUrl=fileUrl(result?.data?.[0]);
        if(!videoUrl)throw new Error("Provider returned no video file URL · raw result "+JSON.stringify(result?.data||result).slice(0,500));
        const monitor=desk.querySelector("#mvd-output-monitor");
        if(!monitor)throw new Error("Video Desk output monitor is unavailable.");
        const preview=document.createElement("video");
        preview.className="mvd-wan21-output";preview.controls=true;preview.playsInline=true;preview.preload="metadata";preview.src=videoUrl;
        const apply=document.createElement("button");apply.type="button";apply.className="secondary";apply.textContent="APPLY TRAMPILLERA MEDIA WATERMARK";
        monitor.replaceChildren(preview,apply);
        $("mvd-wan21-result").replaceChildren(preview.cloneNode());
        apply.addEventListener("click",async()=>{
          apply.disabled=true;apply.textContent="EMBEDDING WATERMARK…";
          status($("mvd-wan21-detail"),"WATERMARKING PROVIDER VIDEO · ORIGINAL PROVIDER FILE IS NOT OFFERED AS DOWNLOAD");
          try{
            const blob=await watermarkVideo(videoUrl),url=URL.createObjectURL(blob);
            const finalVideo=document.createElement("video");finalVideo.className="mvd-wan21-output";finalVideo.controls=true;finalVideo.playsInline=true;finalVideo.src=url;
            const link=document.createElement("a");link.href=url;link.download="trampillera-media-wan21-watermarked.webm";link.className="mvd-wan21-link";link.textContent="↓ DOWNLOAD WATERMARKED VIDEO · WEBM";
            monitor.replaceChildren(finalVideo,link);
            $("mvd-wan21-result").replaceChildren(finalVideo.cloneNode(),link.cloneNode(true));
            status($("mvd-wan21-state"),"WATERMARKED OUTPUT READY","ok");
            status($("mvd-wan21-detail"),"TRAMPILLERA MEDIA WATERMARK EMBEDDED · "+(blob.size/1048576).toFixed(2)+" MB · WEBM EXPORT","ok");
            desk.querySelector("#mvd-render-state").textContent="WAN 2.1 FAST · WATERMARKED OUTPUT READY";
            desk.querySelector("#mvd-job-state").textContent="COMPLETED · WATERMARK EMBEDDED · TRAMPILLERA MEDIA";
            desk.querySelector("#mvd-progress-title").textContent="WAN 2.1 FAST · WATERMARKED VIDEO READY";
            desk.querySelector("#mvd-progress-detail").textContent="A watermarked WebM was created in the browser. Original provider video is not offered as the studio download.";
          }catch(error){
            apply.disabled=false;apply.textContent="RETRY WATERMARK";
            status($("mvd-wan21-state"),"WATERMARK FAILED","error");
            status($("mvd-wan21-detail"),"NO WATERMARKED EXPORT · "+(error?.message||String(error)),"error");
            desk.querySelector("#mvd-job-state").textContent="WATERMARK FAILED · ORIGINAL PROVIDER FILE NOT OFFERED FOR DOWNLOAD";
          }
        });
        status($("mvd-wan21-state"),"VIDEO RETURNED · WATERMARK PENDING");
        status($("mvd-wan21-detail"),"PROVIDER RETURNED A VIDEO · TAP APPLY TRAMPILLERA MEDIA WATERMARK BEFORE DOWNLOADING");
        desk.querySelector("#mvd-render-state").textContent="WAN 2.1 FAST · WATERMARK PENDING";
        desk.querySelector("#mvd-job-state").textContent="VIDEO RETURNED · WATERMARK REQUIRED BEFORE EXPORT";
        desk.querySelector("#mvd-progress-title").textContent="WAN 2.1 FAST · VIDEO RETURNED";
        desk.querySelector("#mvd-progress-detail").textContent="Provider output received · watermark is a separate user-triggered step.";
      }catch(error){
        status($("mvd-wan21-state"),"GENERATION FAILED","error");
        status($("mvd-wan21-detail"),"NO VERIFIED VIDEO OUTPUT · "+(error?.message||String(error)),"error");
        desk.querySelector("#mvd-job-state").textContent="WAN 2.1 GENERATION FAILED · NO VERIFIED OUTPUT";
      }finally{busy=false;$("mvd-wan21-generate").disabled=!(connected&&$("mvd-wan21-consent").checked);}
    });
  }

  if(document.getElementById("magolamaq-video-desk"))init();
  else new MutationObserver((records,observer)=>{
    if(document.getElementById("magolamaq-video-desk")){observer.disconnect();init();}
  }).observe(document.body,{childList:true,subtree:true});
})();
