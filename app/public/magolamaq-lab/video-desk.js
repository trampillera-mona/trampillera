(() => {
  "use strict";
  const nav = document.querySelector(".platform-nav");
  const main = document.querySelector(".workspace-main");
  if (!nav || !main || document.getElementById("magolamaq-video-desk")) return;

  const button = document.createElement("button");
  button.className = "nav-item";
  button.dataset.magolamaqVideoDesk = "true";
  button.innerHTML = '<span>▶</span> AI VIDEO DESK <small>IMAGE / TEXT</small>';
  const timelineNav = nav.querySelector('[data-view="timeline"]');
  nav.insertBefore(button, timelineNav || null);

  const desk = document.createElement("section");
  desk.id = "magolamaq-video-desk";
  desk.className = "app-view mvd-view";
  desk.innerHTML = `
    <div class="view-heading"><div><div class="section-kicker">MAGOLAMAQ · GENERATIVE PRODUCTION</div><h2>AI Video Generation Desk</h2><p>Prepare an image-to-video or text-to-video production job, inspect the source and define delivery settings.</p></div><span class="mvd-status" id="mvd-status">PREPARATION MODE</span></div>
    <div class="mvd-grid">
      <section class="mvd-panel">
        <div class="mvd-panel-head"><div><span class="section-kicker">01 / SOURCE MEDIA</span><h3>Image input</h3></div><span class="mvd-mini-state" id="mvd-source-state">NO IMAGE</span></div>
        <label class="mvd-upload" id="mvd-dropzone" for="mvd-file"><input id="mvd-file" type="file" accept="image/png,image/jpeg,image/webp"><span class="mvd-upload-icon">＋</span><b>DROP IMAGE HERE OR BROWSE</b><small>PNG · JPG · WEBP · local browser preview</small></label>
        <div class="mvd-source-preview" id="mvd-source-preview"><div class="mvd-placeholder"><span>▧</span><b>NO SOURCE IMAGE</b><small>Upload a still image to inspect it before preparing the video job.</small></div></div>
        <div class="mvd-file-meta" id="mvd-file-meta">No file selected.</div>
        <button class="mvd-text-button" id="mvd-remove-image" type="button" disabled>REMOVE SOURCE IMAGE</button>
        <p class="mvd-note">The selected image stays in this browser session. It is not uploaded to a GPU worker or cloud storage in this version.</p>
      </section>
      <section class="mvd-panel">
        <div class="mvd-panel-head"><div><span class="section-kicker">02 / STORY & DIRECTION</span><h3>Scene prompt</h3></div><span class="mvd-mini-state">CREATIVE INPUT</span></div>
        <label class="mvd-label" for="mvd-mode">GENERATION MODE</label><select id="mvd-mode"><option value="image-to-video">Image-to-Video · animate source image</option><option value="text-to-video">Text-to-Video · generate from prompt</option></select>
        <label class="mvd-label" for="mvd-prompt">SCRIPT / SCENE DESCRIPTION</label><textarea id="mvd-prompt" rows="8" placeholder="Describe the scene, character actions, camera movement, environment, lighting, atmosphere, dialogue and sound direction…"></textarea>
        <div class="mvd-prompt-tools"><button type="button" id="mvd-example">INSERT CINEMATIC EXAMPLE</button><span id="mvd-prompt-count">0 characters</span></div>
        <label class="mvd-label" for="mvd-negative">NEGATIVE PROMPT / EXCLUSIONS</label><textarea id="mvd-negative" rows="3" placeholder="Flicker, distorted anatomy, identity drift, unwanted text…"></textarea>
        <div class="mvd-field-grid">
          <label>MODEL PROFILE<select id="mvd-model"><option value="wan-2.2">Wan 2.2</option><option value="ltx-video">LTX-Video</option><option value="framepack">FramePack</option><option value="hunyuan-video-1.5">HunyuanVideo 1.5</option><option value="cogvideox">CogVideoX</option></select></label>
          <label>DURATION<select id="mvd-duration"><option>5</option><option selected>6</option><option>8</option><option>10</option><option>15</option></select></label>
          <label>ASPECT RATIO<select id="mvd-ratio"><option>16:9</option><option>9:16</option><option>1:1</option><option>2.39:1</option></select></label>
          <label>RESOLUTION<select id="mvd-resolution"><option>480p</option><option selected>720p</option><option>1080p</option></select></label>
          <label>FRAME RATE<select id="mvd-fps"><option>24</option><option>25</option><option>30</option><option>50</option><option>60</option></select></label>
          <label>SEED<input id="mvd-seed" type="number" min="0" max="2147483647" placeholder="Random"></label>
        </div>
      </section>
    </div>
    <section class="mvd-panel mvd-output-panel">
      <div class="mvd-panel-head"><div><span class="section-kicker">03 / RENDER MONITOR</span><h3>Preview & render output</h3></div><span class="mvd-mini-state" id="mvd-render-state">WAITING FOR WORKER</span></div>
      <div class="mvd-preview-grid">
        <div class="mvd-preview-box"><div class="mvd-preview-label">SOURCE / INPUT</div><div id="mvd-source-monitor" class="mvd-monitor"><span>UPLOAD AN IMAGE</span></div></div>
        <div class="mvd-preview-box"><div class="mvd-preview-label">GENERATED VIDEO / OUTPUT</div><div class="mvd-monitor mvd-video-monitor" id="mvd-output-monitor"><div><span>▶</span><b>NO RENDERED VIDEO</b><small>Real worker output will appear here after a successful generation.</small></div></div></div>
      </div>
      <div class="mvd-progress"><div><b id="mvd-progress-title">RENDER STATUS: NOT STARTED</b><span id="mvd-progress-detail">No job dispatched · no simulated progress</span></div><div class="mvd-progress-track"><i></i></div></div>
      <div class="mvd-delivery">
        <div><span class="section-kicker">04 / DELIVERY SETTINGS</span><h3>Output format</h3></div>
        <div class="mvd-field-grid mvd-delivery-fields">
          <label>FILE FORMAT<select id="mvd-format"><option value="mp4">MP4 · H.264</option><option value="webm">WebM · VP9</option><option value="mov">MOV · ProRes (worker required)</option><option value="gif">GIF · animated preview</option></select></label>
          <label>QUALITY<select id="mvd-quality"><option>Standard</option><option selected>High</option><option>Maximum</option></select></label>
          <label>OUTPUT AUDIO<select id="mvd-audio"><option value="include">Include audio</option><option value="silent">Silent video</option><option value="separate">Separate audio track</option></select></label>
        </div>
        <div class="mvd-actions"><button class="primary" id="mvd-generate-local">▶ GENERATE VIDEO · LOCAL 2.5D</button><button class="secondary" id="mvd-prepare">CREATE VIDEO JOB MANIFEST</button><button class="secondary" id="mvd-download-job" disabled>DOWNLOAD JOB JSON</button><button class="secondary" id="mvd-reset">RESET FORM</button></div><p class="mvd-note">LOCAL MODE: animates the uploaded still image with procedural 2.5D camera motion and exports a browser video file. The scene prompt is saved with the job but does not drive neural video generation. Text-to-Video and GPU AI inference are not connected.</p>
        <div class="mvd-honesty" id="mvd-job-state">READY TO PREPARE · AI GENERATION BACKEND NOT CONNECTED</div>
        <div class="mvd-note">The manifest records the requested source filename and settings; it does not contain or upload the image. MP4 / WebM / MOV / GIF are delivery targets, not proof that those encoders are available. A GPU worker and storage adapter are required for actual AI rendering and downloadable output.</div>
      </div>
    </section>
  `;
  main.appendChild(desk);

  const $ = id => desk.querySelector("#" + id);
  let sourceFile = null, sourceUrl = null, latestJob = null;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function setView() {
    document.querySelectorAll(".app-view").forEach(view => view.classList.toggle("active", view === desk));
    document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item === button));
    window.scrollTo({top:0,behavior:"smooth"});
  }
  button.addEventListener("click", setView);
  document.querySelectorAll("[data-go]").forEach(item => item.addEventListener("click", () => {
    if (item.dataset.go === "video" || item.dataset.go === "aivideos") setView();
  }));

  function setSource(file) {
    if (!file) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { $("mvd-job-state").textContent = "SOURCE REJECTED · USE PNG, JPG OR WEBP"; return; }
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    sourceFile = file; sourceUrl = URL.createObjectURL(file); latestJob = null;
    const img = document.createElement("img"); img.src = sourceUrl; img.alt = "Uploaded source image preview";
    $("mvd-source-preview").replaceChildren(img);
    $("mvd-source-monitor").replaceChildren(img.cloneNode());
    $("mvd-file-meta").textContent = file.name + " · " + (file.size / 1048576).toFixed(2) + " MB · " + file.type;
    $("mvd-source-state").textContent = "IMAGE LOADED";
    $("mvd-remove-image").disabled = false;
    $("mvd-job-state").textContent = "SOURCE READY · FILE IS LOCAL ONLY";
    updateMode();
  }
  function clearSource() {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    sourceFile = null; sourceUrl = null; latestJob = null;
    $("mvd-source-preview").innerHTML = '<div class="mvd-placeholder"><span>▧</span><b>NO SOURCE IMAGE</b><small>Upload a still image to inspect it before preparing the video job.</small></div>';
    $("mvd-source-monitor").innerHTML = "<span>UPLOAD AN IMAGE</span>";
    $("mvd-file-meta").textContent = "No file selected.";
    $("mvd-source-state").textContent = "NO IMAGE";
    $("mvd-remove-image").disabled = true;
    $("mvd-download-job").disabled = true;
    updateMode();
  }
  $("mvd-file").addEventListener("change", e => setSource(e.target.files[0]));
  $("mvd-remove-image").addEventListener("click", clearSource);
  const drop = $("mvd-dropzone");
  ["dragenter","dragover"].forEach(name => drop.addEventListener(name, e => { e.preventDefault(); drop.classList.add("dragging"); }));
  ["dragleave","drop"].forEach(name => drop.addEventListener(name, e => { e.preventDefault(); drop.classList.remove("dragging"); }));
  drop.addEventListener("drop", e => setSource(e.dataTransfer.files[0]));
  $("mvd-mode").addEventListener("change", updateMode);
  function updateMode() {
    const imageMode = $("mvd-mode").value === "image-to-video";
    $("mvd-source-state").textContent = sourceFile ? "IMAGE LOADED" : (imageMode ? "IMAGE REQUIRED" : "OPTIONAL IMAGE");
    $("mvd-status").textContent = imageMode ? "IMAGE-TO-VIDEO" : "TEXT-TO-VIDEO";
  }
  $("mvd-prompt").addEventListener("input", () => $("mvd-prompt-count").textContent = $("mvd-prompt").value.length + " characters");
  $("mvd-example").addEventListener("click", () => {
    $("mvd-prompt").value = "A cinematic sequence. The camera slowly pushes toward the main character. The character turns naturally, looks toward the camera and begins walking into the scene. Subtle environmental motion, realistic body movement, consistent identity and wardrobe, cinematic lighting, smooth camera movement, detailed film-quality composition. Preserve the original image composition and character identity.";
    $("mvd-prompt").dispatchEvent(new Event("input"));
  });
  function buildJob() {
    const mode = $("mvd-mode").value, prompt = $("mvd-prompt").value.trim();
    if (mode === "image-to-video" && !sourceFile) { $("mvd-job-state").textContent = "JOB NOT CREATED · UPLOAD A SOURCE IMAGE"; return null; }
    if (!prompt) { $("mvd-job-state").textContent = "JOB NOT CREATED · WRITE A SCENE PROMPT"; return null; }
    return {
      schema:"magolamaq.video-job/v2",
      jobId:"mvd-" + Date.now().toString(36),
      createdAt:new Date().toISOString(),
      studio:"MAGOLAMAQ AI FILM & DIGITAL WORLD PRODUCTION STUDIO",
      mode,
      source:sourceFile ? {fileName:sourceFile.name,mimeType:sourceFile.type,sizeBytes:sourceFile.size,transferStatus:"not-uploaded"} : null,
      prompt:{text:prompt,negative:$("mvd-negative").value.trim()},
      generation:{modelId:$("mvd-model").value,durationSeconds:Number($("mvd-duration").value),aspectRatio:$("mvd-ratio").value,resolution:$("mvd-resolution").value,fps:Number($("mvd-fps").value),seed:$("mvd-seed").value===""?null:Number($("mvd-seed").value)},
      delivery:{format:$("mvd-format").value,quality:$("mvd-quality").value,audio:$("mvd-audio").value},
      execution:{status:"not-dispatched",worker:"not-configured",inferenceVerified:false,reason:"No GPU worker API or upload adapter is connected."},
      limitations:["Source image remains in the browser and is not embedded in this JSON.","This manifest does not execute a model or start rendering.","A GPU worker, model runtime, job queue and artifact storage adapter are required."]
    };
  }
  let localRenderRunning=false;
  $("mvd-generate-local").addEventListener("click",()=>{
    if(localRenderRunning){window.dispatchEvent(new CustomEvent("magolamaq:local-render-cancel"));$("mvd-generate-local").textContent="CANCELLING…";return;}
    if($("mvd-mode").value!=="image-to-video"){ $("mvd-job-state").textContent="LOCAL ENGINE NEEDS AN IMAGE · TEXT-TO-VIDEO AI IS NOT CONNECTED"; return; }
    if(!sourceFile){$("mvd-job-state").textContent="UPLOAD AN IMAGE BEFORE GENERATING";return;}
    if(!$("mvd-prompt").value.trim()){$("mvd-job-state").textContent="WRITE A SCENE PROMPT BEFORE GENERATING";return;}
    localRenderRunning=true;$("mvd-generate-local").textContent="CANCEL LOCAL RENDER";$("mvd-generate-local").classList.add("is-rendering");
    $("mvd-job-state").textContent="RENDERING · BROWSER-LOCAL PROCEDURAL 2.5D · NOT AI INFERENCE";
    $("mvd-progress-title").textContent="LOCAL RENDER: STARTING";$("mvd-progress-detail").textContent="Waiting for the browser video engine…";
    window.dispatchEvent(new CustomEvent("magolamaq:local-render-request",{detail:{file:sourceFile,duration:Number($("mvd-duration").value),fps:Number($("mvd-fps").value),audio:$("mvd-audio").value}}));
  });
  window.addEventListener("magolamaq:local-render-progress",event=>{
    const d=event.detail||{};$("mvd-progress-title").textContent="LOCAL RENDER: "+Math.round(d.progress||0)+"%";$("mvd-progress-detail").textContent="Frame "+(d.frame||0)+" / "+(d.total||0)+" · browser-local render";
  });
  window.addEventListener("magolamaq:local-render-status",event=>{
    const d=event.detail||{};
    if(d.status==="RENDERING"){localRenderRunning=true;$("mvd-render-state").textContent="RENDERING · LOCAL";$("mvd-status").textContent="LOCAL RENDERING";return;}
    localRenderRunning=false;$("mvd-generate-local").textContent="▶ GENERATE VIDEO · LOCAL 2.5D";$("mvd-generate-local").classList.remove("is-rendering");
    $("mvd-render-state").textContent=d.status==="COMPLETED"?"LOCAL OUTPUT READY":d.status;
    $("mvd-job-state").textContent=(d.status||"STATUS")+" · "+(d.message||"");
    if(d.status==="CANCELLED"||d.status==="FAILED"){$("mvd-progress-title").textContent=d.status;$("mvd-progress-detail").textContent=d.message||"No output created.";}
  });
  window.addEventListener("magolamaq:export",event=>{
    const d=event.detail||{};if(!d.blob)return;
    const url=URL.createObjectURL(d.blob),video=document.createElement("video");
    video.controls=true;video.playsInline=true;video.src=url;video.className="mvd-generated-video";
    const link=document.createElement("a");link.href=url;link.download=d.name||"magolamaq-local-render.webm";link.textContent="↓ DOWNLOAD RENDERED VIDEO";link.className="mvd-download-output";
    const monitor=$("mvd-output-monitor");monitor.replaceChildren(video,link);
    $("mvd-progress-title").textContent="RENDER COMPLETE · FILE READY";$("mvd-progress-detail").textContent=(d.meta||"Local browser export")+" · downloadable";
    $("mvd-render-state").textContent="OUTPUT READY";$("mvd-job-state").textContent="COMPLETED · LOCAL VIDEO FILE CREATED";
  });
  $("mvd-prepare").addEventListener("click", () => {
    latestJob = buildJob(); if (!latestJob) return;
    $("mvd-download-job").disabled = false;
    $("mvd-job-state").textContent = "MANIFEST CREATED · " + latestJob.jobId + " · NOT DISPATCHED";
  });
  $("mvd-download-job").addEventListener("click", () => {
    if (!latestJob) return;
    const blob = new Blob([JSON.stringify(latestJob,null,2)],{type:"application/json"});
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href=url; a.download=latestJob.jobId+".json"; a.click(); URL.revokeObjectURL(url);
  });
  $("mvd-reset").addEventListener("click", () => {
    clearSource(); $("mvd-prompt").value=""; $("mvd-negative").value=""; $("mvd-prompt-count").textContent="0 characters";
    $("mvd-mode").value="image-to-video"; $("mvd-job-state").textContent="FORM RESET · NO JOB CREATED"; updateMode();
  });
  updateMode();
})();