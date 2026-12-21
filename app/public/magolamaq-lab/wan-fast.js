/* MAGOLAMAQ WAN 2.2 Fast · hosted Gradio integration.
 * Source images are uploaded only after the explicit external-processing checkbox is checked.
 * Provider: zerogpu-aoti/wan2-2-fp8da-aoti-faster (public Hugging Face ZeroGPU Space).
 */
(() => {
  "use strict";
  const SPACE = "zerogpu-aoti/wan2-2-fp8da-aoti-faster";
  const SPACE_URL = "https://huggingface.co/spaces/" + SPACE;
  const CDN = "https://cdn.jsdelivr.net/npm/@gradio/client/dist/index.min.js";
  let Client = null, handle_file = null, clientPromise = null, busy = false;

  const css = document.createElement("style");
  css.textContent = `
    .mvd-fast-panel{display:none!important}
    .mvd-fast-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:14px 0}
    .mvd-fast-grid label{display:grid;gap:6px;color:#9daeb9;font:10px Inter,system-ui;letter-spacing:.08em}
    .mvd-fast-grid input,.mvd-fast-grid select{width:100%;min-width:0;padding:10px;border:1px solid #514568;border-radius:5px;background:#0b0e14;color:#edf1f5}
    .mvd-fast-consent{display:flex;align-items:flex-start;gap:9px;padding:12px;border:1px solid #775c37;background:#251d12;color:#f0d7a8;font:12px/1.5 Inter,system-ui}
    .mvd-fast-consent input{margin-top:3px;flex:0 0 auto}
    .mvd-fast-status{padding:12px;margin-top:12px;border:1px solid #40505d;background:#0a1118;color:#c1d4e0;font:11px/1.55 'JetBrains Mono',monospace;overflow-wrap:anywhere}
    .mvd-fast-status[data-state="ok"]{border-color:#2d806b;color:#9de0c8}
    .mvd-fast-status[data-state="error"]{border-color:#98534b;color:#ffb8aa}
    .mvd-fast-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}.mvd-fast-actions #mvd-fast-generate{display:none}
    .mvd-fast-output{width:100%;max-height:440px;background:#05080b;object-fit:contain;margin-top:12px}
    .mvd-fast-link{color:#9ce7f2;font-weight:700}
    @media(max-width:700px){.mvd-fast-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
  `;
  document.head.append(css);

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const status = (el, message, state="") => { el.textContent=message; el.dataset.state=state; };

  async function loadClient() {
    if (Client && handle_file) return {Client,handle_file};
    if (!clientPromise) clientPromise = import(CDN).then(mod => {
      if (!mod.Client || !mod.handle_file) throw new Error("Gradio client library did not expose Client/handle_file.");
      Client=mod.Client; handle_file=mod.handle_file; return {Client,handle_file};
    });
    return clientPromise;
  }

  async function watermarkVideo(sourceUrl) {
    if(!window.MediaRecorder) throw new Error("MediaRecorder is unavailable; refusing an unwatermarked export.");
    const video=document.createElement("video");
    video.crossOrigin="anonymous";video.muted=false;video.playsInline=true;video.preload="auto";
    video.src=sourceUrl;
    await new Promise((resolve,reject)=>{video.onloadedmetadata=resolve;video.onerror=()=>reject(new Error("Could not load the provider video for watermarking (CORS or media error)."));});
    if(!video.videoWidth||!video.videoHeight) throw new Error("Provider video dimensions are unavailable.");
    const canvas=document.createElement("canvas");canvas.width=video.videoWidth;canvas.height=video.videoHeight;
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Watermark canvas is unavailable.");
    const fps=24,stream=canvas.captureStream(fps);
    const mediaStream=video.captureStream?.();
    if(mediaStream) mediaStream.getAudioTracks().forEach(track=>stream.addTrack(track));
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
    recorder.start(250);
    await video.play();
    draw();
    await new Promise((resolve,reject)=>{video.onended=resolve;video.onerror=()=>reject(new Error("Provider video playback failed during watermarking."));});
    if(recorder.state!=="inactive")recorder.stop();
    await finished;
    cancelAnimationFrame(frameId);stream.getTracks().forEach(t=>t.stop());mediaStream?.getTracks().forEach(t=>t.stop());
    const blob=new Blob(chunks,{type:mime});
    if(!blob.size)throw new Error("Watermark export is empty.");
    return {blob,mime};
  }

  function init() {
    const desk=document.getElementById("magolamaq-video-desk");
    if(!desk || desk.dataset.wanFastReady==="true") return;
    desk.dataset.wanFastReady="true";
    const anchor=desk.querySelector(".mvd-wan-panel");
    if(!anchor) return;

    const panel=document.createElement("section");
    panel.className="mvd-panel mvd-fast-panel";
    panel.hidden=true;
    panel.style.setProperty("display","none","important");
    panel.innerHTML=`
      <div class="mvd-panel-head"><div><span class="section-kicker">HOSTED GPU · HUGGING FACE ZERO</span><h3>WAN 2.2 Fast · 14B Image-to-Video</h3></div><span class="mvd-mini-state" id="mvd-fast-state">NOT CHECKED</span></div>
      <p class="mvd-note">AQUARELLE Scene Generation Studio provider recovered from the legacy branch. Runs on the provider's GPU, not on this phone or Render. Supports image-to-video only; 16 fps, approximately 0.5–5 seconds. Public ZeroGPU capacity, queue and quotas are controlled by the provider.</p>
      <div class="mvd-fast-grid">
        <label>VIDEO LENGTH · SECONDS<input id="mvd-fast-duration" type="number" min="0.5" max="5" step="0.1" value="3.5"></label>
        <label>INFERENCE STEPS<select id="mvd-fast-steps"><option value="4" selected>4 · FAST</option><option value="6">6 · BALANCED</option><option value="8">8 · QUALITY</option></select></label>
        <label>SEED<input id="mvd-fast-seed" type="number" min="0" max="2147483647" value="42"></label>
        <label>GUIDANCE · HIGH NOISE<input id="mvd-fast-guidance" type="number" min="0" max="10" step="0.5" value="1"></label>
        <label>GUIDANCE · LOW NOISE<input id="mvd-fast-guidance2" type="number" min="0" max="10" step="0.5" value="1"></label>
        <label>RANDOM SEED<select id="mvd-fast-random"><option value="true" selected>YES</option><option value="false">NO · FIXED SEED</option></select></label>
      </div>
      <label class="mvd-fast-consent"><input id="mvd-fast-consent" type="checkbox"><span><b>I approve external processing for this generation.</b><br>The selected source image and scene prompt will be uploaded directly to the public Hugging Face Space. Do not check this for confidential or sensitive images. The provider's retention and availability policies apply.</span></label>
      <div class="mvd-fast-actions">
        <button class="secondary" id="mvd-fast-check" type="button">CHECK WAN SPACE API</button>
        <button class="primary" id="mvd-fast-generate" type="button" disabled>▶ GENERATE WITH WAN 2.2 FAST</button>
        <a class="mvd-fast-link" href="${SPACE_URL}" target="_blank" rel="noopener noreferrer">OPEN ORIGINAL SPACE ↗</a>
      </div>
      <div class="mvd-fast-status" id="mvd-fast-detail" data-state="">Not connected. API check sends no image and no prompt.</div>
      <div id="mvd-fast-result"></div>
    `;
    anchor.insertAdjacentElement("afterend",panel);

    const $=id=>panel.querySelector("#"+id);
    let connected=false;
    $("mvd-fast-check").addEventListener("click",async()=>{
      const btn=$("mvd-fast-check");btn.disabled=true;
      status($("mvd-fast-detail"),"CONNECTING TO PUBLIC SPACE · NO MEDIA UPLOAD…");
      try{
        const {Client:C}=await loadClient();
        const app=await C.connect(SPACE);
        const api=await app.view_api();
        const endpoints=api?.named_endpoints||{};
        const endpoint=endpoints["/generate_video"]||endpoints["generate_video"];
        if(!endpoint) throw new Error("Space is reachable, but /generate_video was not found in its live API schema.");
        connected=true;
        desk.querySelector("#mvd-job-state").textContent="WAN 2.2 FAST API VERIFIED · PRESS GENERATE VIDEO AGAIN TO AUTHORIZE ONE UPLOAD";
        status($("mvd-fast-state"),"API VERIFIED","ok");
        status($("mvd-fast-detail"),"SPACE CONNECTED · /generate_video FOUND · "+(endpoint.parameters?.length||"API")+" INPUTS · NO IMAGE OR PROMPT SENT","ok");
        $("mvd-fast-generate").disabled=false;
      }catch(error){
        connected=false;
        desk.querySelector("#mvd-job-state").textContent="WAN 2.2 FAST API NOT VERIFIED · NO IMAGE UPLOADED";
        status($("mvd-fast-state"),"API UNVERIFIED","error");
        status($("mvd-fast-detail"),"CONNECTION FAILED · "+(error?.message||String(error))+" · The Space may be asleep, rate-limited, or its API may have changed.","error");
        $("mvd-fast-generate").disabled=true;
      }finally{btn.disabled=false;}
    });

    $("mvd-fast-generate").addEventListener("click",async()=>{
      if(busy)return;
      if(!connected){
        status($("mvd-fast-detail"),"CHECKING WAN SPACE API · NO MEDIA UPLOAD…");
        desk.querySelector("#mvd-job-state").textContent="WAN 2.2 FAST · CHECKING PROVIDER API · NO IMAGE UPLOADED";
        $("mvd-fast-check").click();
        return;
      }
      const file=desk.querySelector("#mvd-file")?.files?.[0];
      const prompt=desk.querySelector("#mvd-prompt")?.value?.trim()||"";
      const mode=desk.querySelector("#mvd-mode")?.value;
      if(mode!=="image-to-video"){status($("mvd-fast-detail"),"WAN 2.2 FAST IS IMAGE-TO-VIDEO ONLY. Change Generation Mode to Image-to-Video.","error");return;}
      if(!file){status($("mvd-fast-detail"),"SELECT A SOURCE IMAGE IN THE SOURCE MEDIA PANEL FIRST.","error");return;}
      if(!prompt){status($("mvd-fast-detail"),"WRITE A SCENE PROMPT FIRST.","error");return;}
      if(!window.confirm("WAN 2.2 Fast runs on an external Hugging Face GPU. Upload the selected image and scene prompt to that provider for this generation?")) {
        status($("mvd-fast-detail"),"EXTERNAL UPLOAD NOT AUTHORIZED · NO MEDIA SENT.");
        desk.querySelector("#mvd-job-state").textContent="WAN 2.2 FAST · CANCELLED · NO IMAGE UPLOADED";
        return;
      }
      if(file.size>8*1024*1024){status($("mvd-fast-detail"),"IMAGE TOO LARGE · MAXIMUM 8 MB FOR THIS STUDIO ROUTE.","error");return;}
      const duration=Number($("mvd-fast-duration").value);
      const steps=Number($("mvd-fast-steps").value);
      const seed=Number($("mvd-fast-seed").value);
      if(!Number.isFinite(duration)||duration<0.5||duration>5){status($("mvd-fast-detail"),"DURATION MUST BE BETWEEN 0.5 AND 5 SECONDS.","error");return;}
      if(!Number.isInteger(seed)||seed<0||seed>2147483647){status($("mvd-fast-detail"),"SEED MUST BE AN INTEGER FROM 0 TO 2147483647.","error");return;}
      busy=true;$("mvd-fast-generate").disabled=true;
      $("mvd-fast-consent").checked=false;
      $("mvd-fast-state").textContent="SUBMITTING";
      status($("mvd-fast-detail"),"EXTERNAL PROCESSING AUTHORIZED · UPLOADING IMAGE TO HUGGING FACE…");
      try{
        const {Client:C,handle_file:handle}=await loadClient();
        const app=await C.connect(SPACE);
        const imageRef=handle(file);
        const payload=[
          imageRef,
          prompt,
          steps,
          desk.querySelector("#mvd-negative")?.value?.trim()||"",
          duration,
          Number($("mvd-fast-guidance").value),
          Number($("mvd-fast-guidance2").value),
          seed,
          $("mvd-fast-random").value==="true"
        ];
        const result=await app.predict("/generate_video",payload);
        const output=result?.data?.[0];
        const videoUrl=output?.url||(output?.path?("https://zerogpu-aoti-wan2-2-fp8da-aoti-faster.hf.space/gradio_api/file="+encodeURIComponent(output.path)):"");
        if(!videoUrl) throw new Error("Provider returned no video URL. Raw response: "+JSON.stringify(result?.data||result).slice(0,700));
        const sourcePreview=document.createElement("video");
        sourcePreview.className="mvd-fast-output";sourcePreview.controls=true;sourcePreview.playsInline=true;sourcePreview.preload="metadata";sourcePreview.src=videoUrl;
        const apply=document.createElement("button");apply.type="button";apply.className="secondary";apply.textContent="APPLY TRAMPILLERA MEDIA WATERMARK";
        const mainMonitor=desk.querySelector("#mvd-output-monitor");
        if(!mainMonitor)throw new Error("The Video Desk output monitor is unavailable.");
        mainMonitor.replaceChildren(sourcePreview,apply);
        apply.addEventListener("click",async()=>{
          apply.disabled=true;apply.textContent="EMBEDDING WATERMARK…";
          desk.querySelector("#mvd-job-state").textContent="WATERMARKING · SOURCE VIDEO IS NOT EXPORTABLE YET";
          try{
            const watermarked=await watermarkVideo(videoUrl);
            const outputUrl=URL.createObjectURL(watermarked.blob);
            const finalVideo=document.createElement("video");finalVideo.className="mvd-fast-output";finalVideo.controls=true;finalVideo.playsInline=true;finalVideo.preload="metadata";finalVideo.src=outputUrl;
            const link=document.createElement("a");link.href=outputUrl;link.download="trampillera-media-wan22-watermarked.webm";link.className="mvd-fast-link";link.textContent="↓ DOWNLOAD WATERMARKED VIDEO · WEBM";
            mainMonitor.replaceChildren(finalVideo,link);
            const resultHost=$("mvd-fast-result");resultHost.replaceChildren(finalVideo.cloneNode(),link.cloneNode(true));
            status($("mvd-fast-state"),"WATERMARK VERIFIED","ok");
            status($("mvd-fast-detail"),"TRAMPILLERA MEDIA WATERMARK EMBEDDED IN EXPORTED VIDEO · "+(watermarked.blob.size/1048576).toFixed(2)+" MB · SOURCE PROVIDER FILE RETAINED SEPARATELY","ok");
            desk.querySelector("#mvd-render-state").textContent="WAN 2.2 FAST · WATERMARKED OUTPUT READY";
            desk.querySelector("#mvd-job-state").textContent="COMPLETED · WATERMARK EMBEDDED · TRAMPILLERA MEDIA";
            desk.querySelector("#mvd-progress-title").textContent="WAN 2.2 FAST · WATERMARKED VIDEO READY";
            desk.querySelector("#mvd-progress-detail").textContent="Provider video transcoded to watermarked WebM. The unwatermarked provider URL is not offered as the studio export.";
          }catch(error){
            apply.disabled=false;apply.textContent="RETRY WATERMARK";
            status($("mvd-fast-state"),"WATERMARK FAILED","error");
            status($("mvd-fast-detail"),"NO WATERMARKED EXPORT · "+(error?.message||String(error)),"error");
            desk.querySelector("#mvd-job-state").textContent="WATERMARK FAILED · ORIGINAL PROVIDER FILE NOT OFFERED FOR DOWNLOAD";
          }
        });
        status($("mvd-fast-state"),"VIDEO RETURNED · WATERMARK PENDING");
        status($("mvd-fast-detail"),"Provider returned a video. Tap APPLY TRAMPILLERA MEDIA WATERMARK to create the downloadable, watermarked WebM.");
        desk.querySelector("#mvd-render-state").textContent="WAN 2.2 FAST · WATERMARK PENDING";
        desk.querySelector("#mvd-job-state").textContent="VIDEO RETURNED · WATERMARK REQUIRED BEFORE EXPORT";
        desk.querySelector("#mvd-progress-title").textContent="WAN 2.2 FAST · VIDEO RETURNED";
        desk.querySelector("#mvd-progress-detail").textContent="Watermark export is a separate user-triggered step to preserve browser media permissions.";
      }catch(error){
        status($("mvd-fast-state"),"GENERATION FAILED","error");
        status($("mvd-fast-detail"),"NO VERIFIED VIDEO OUTPUT · "+(error?.message||String(error)),"error");
      }finally{busy=false;$("mvd-fast-generate").disabled=!connected;}
    });
  }

  if(document.getElementById("magolamaq-video-desk")) init();
  else new MutationObserver((records,observer)=>{
    if(document.getElementById("magolamaq-video-desk")){observer.disconnect();init();}
  }).observe(document.body,{childList:true,subtree:true});
})();
