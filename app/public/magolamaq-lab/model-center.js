(() => {
  "use strict";
  const root = document.getElementById("view-models");
  if (!root || document.getElementById("magolamaq-model-center")) return;

  const registry = [
    { id:"wan-2.2", name:"Wan 2.2", family:"Alibaba", role:"Primary scene generation", tasks:["text-to-video","image-to-video"], weights:"Open weights; verify exact checkpoint license", runtime:"ComfyUI / Diffusers worker", profile:"cinematic" },
    { id:"ltx-video", name:"LTX-Video", family:"Lightricks", role:"Fast drafts and previs", tasks:["text-to-video","image-to-video"], weights:"Open weights; verify version license", runtime:"LTX worker / ComfyUI", profile:"draft" },
    { id:"framepack", name:"FramePack", family:"lllyasviel", role:"Image animation and long motion sequences", tasks:["image-to-video"], weights:"Open code and model weights; verify checkpoint terms", runtime:"FramePack worker", profile:"image-motion" },
    { id:"hunyuan-video-1.5", name:"HunyuanVideo 1.5", family:"Tencent", role:"Alternative cinematic scene generation", tasks:["text-to-video","image-to-video"], weights:"Open weights; verify model card terms", runtime:"Hunyuan worker / ComfyUI", profile:"cinematic-alt" },
    { id:"cogvideox", name:"CogVideoX", family:"Zhipu AI", role:"Experimental generation and prompt tests", tasks:["text-to-video","image-to-video"], weights:"Open weights; verify model/version license", runtime:"Diffusers / ComfyUI worker", profile:"experimental" }
  ];
  const storeKey = "magolamaq-model-center-v1";
  const read = () => { try { return JSON.parse(localStorage.getItem(storeKey) || "{}"); } catch (_) { return {}; } };
  const saved = read();
  let endpointResponds = false;
  let selected = saved.modelId || "wan-2.2";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const model = () => registry.find(item => item.id === selected) || registry[0];
  const config = () => ({ endpoint: document.getElementById("mc-endpoint").value.trim(), fallback: document.getElementById("mc-fallback").value, modelId:selected });
  const persist = () => localStorage.setItem(storeKey, JSON.stringify(config()));
  const panel = document.createElement("section");
  panel.id = "magolamaq-model-center";
  panel.className = "mc-panel";
  panel.innerHTML = `
    <div class="mc-heading">
      <div><div class="section-kicker">MODEL CENTER / VIDEO GENERATION ROUTER</div><h3>External model backends</h3><p>Register model profiles and prepare portable jobs. No model weights run in this browser.</p></div>
      <span class="mc-state" id="mc-state">NO WORKER CONFIGURED</span>
    </div>
    <div class="mc-grid">
      <div class="mc-card">
        <label for="mc-model">MODEL PROFILE</label>
        <select id="mc-model">${registry.map(m=>`<option value="${m.id}">${m.name} — ${m.role}</option>`).join("")}</select>
        <div class="mc-model-meta" id="mc-model-meta"></div>
        <label for="mc-endpoint">WORKER BASE URL</label>
        <input id="mc-endpoint" type="url" inputmode="url" placeholder="http://127.0.0.1:8188">
        <div class="mc-inline"><button type="button" class="secondary" id="mc-save">SAVE PROFILE</button><button type="button" class="secondary" id="mc-check">CHECK COMFYUI /system_stats</button></div>
        <p class="mc-note">Endpoint is stored in this browser only. Checks ComfyUI /system_stats first, then /health as a fallback. API reachability does not prove model weights or inference. Browser CORS may block local checks.</p>
        <div class="mc-result" id="mc-endpoint-result">Endpoint: NOT CONFIGURED · Model: NOT CONNECTED</div>
      </div>
      <div class="mc-card">
        <label for="mc-prompt">SHOT PROMPT</label>
        <textarea id="mc-prompt" rows="4" placeholder="Describe the scene, action, camera movement, lighting and visual continuity…"></textarea>
        <div class="mc-fields">
          <label>DURATION <select id="mc-duration"><option value="3">3 sec</option><option value="5">5 sec</option><option value="6" selected>6 sec</option><option value="8">8 sec</option><option value="10">10 sec</option></select></label>
          <label>ASPECT RATIO <select id="mc-ratio"><option>16:9</option><option>9:16</option><option>1:1</option><option>2.39:1</option></select></label>
          <label>RESOLUTION <select id="mc-resolution"><option>480p</option><option selected>720p</option><option>1080p</option></select></label>
          <label>SEED <input id="mc-seed" type="number" min="0" max="2147483647" placeholder="Random"></label>
        </div>
        <label for="mc-fallback">WHEN WORKER IS UNAVAILABLE</label>
        <select id="mc-fallback"><option value="hybrid">Browser Hybrid Rig (existing local engine)</option><option value="safe">Safe Canvas (static / safe preview)</option><option value="stop">Stop and wait for worker</option></select>
        <div class="mc-actions"><button type="button" class="primary" id="mc-export">CREATE PORTABLE JOB JSON</button><button type="button" class="secondary" id="mc-copy">COPY JOB JSON</button></div>
        <div class="mc-result" id="mc-job-result">JOB STATE: NOT CREATED · EXECUTION: NOT DISPATCHED</div>
      </div>
    </div>
    <div class="mc-registry-head"><div><b>MODEL REGISTRY</b><small>Five initial video backends · no inferred connection</small></div><span>PROFILE STATUS: CATALOG ONLY</span></div>
    <div class="mc-registry" id="mc-registry"></div>
    <div class="mc-foot">HONEST EXECUTION POLICY · PROFILE ≠ CONNECTED MODEL · ENDPOINT RESPONSE ≠ INFERENCE VERIFIED · JSON EXPORT ≠ RENDER</div>`;
  const toolbar = root.querySelector(".catalog-toolbar");
  root.insertBefore(panel, toolbar || root.firstChild);

  const modelSelect = panel.querySelector("#mc-model");
  modelSelect.value = selected;
  panel.querySelector("#mc-endpoint").value = saved.endpoint || "";
  panel.querySelector("#mc-fallback").value = saved.fallback || "hybrid";

  function renderModel() {
    const m = model();
    panel.querySelector("#mc-model-meta").innerHTML = `<b>${esc(m.family)}</b> · ${esc(m.runtime)}<br><span>${esc(m.tasks.join(" · "))}</span><br><span>${esc(m.weights)}</span>`;
    panel.querySelector("#mc-state").textContent = endpointResponds ? "ENDPOINT RESPONDS" : (panel.querySelector("#mc-endpoint").value.trim() ? "ENDPOINT UNVERIFIED" : "NO WORKER CONFIGURED");
    panel.querySelector("#mc-registry").innerHTML = registry.map(item => `
      <button type="button" class="mc-registry-item ${item.id===selected?"active":""}" data-mc-model="${item.id}">
        <span class="mc-registry-top"><b>${esc(item.name)}</b><i>${item.id===selected?"SELECTED":"NOT CONNECTED"}</i></span>
        <span>${esc(item.role)}</span><small>${esc(item.family)} · ${esc(item.runtime)}</small>
      </button>`).join("");
  }
  modelSelect.addEventListener("change", () => { selected = modelSelect.value; endpointResponds = false; renderModel(); persist(); });
  panel.querySelector("#mc-registry").addEventListener("click", event => {
    const button = event.target.closest("[data-mc-model]");
    if (!button) return;
    selected = button.dataset.mcModel; modelSelect.value = selected; endpointResponds = false; renderModel(); persist();
  });
  panel.querySelector("#mc-save").addEventListener("click", () => {
    persist();
    panel.querySelector("#mc-endpoint-result").textContent = "PROFILE SAVED LOCALLY · " + (config().endpoint || "NO ENDPOINT");
  });
  panel.querySelector("#mc-check").addEventListener("click", async () => {
    const endpoint = config().endpoint.replace(/\/+$/, "");
    const result = panel.querySelector("#mc-endpoint-result");
    if (!endpoint) { result.textContent = "CHECK BLOCKED · ENTER A WORKER BASE URL FIRST"; return; }
    endpointResponds = false;
    panel.querySelector("#mc-state").textContent = "CHECKING ENDPOINT…";
    result.textContent = "REQUESTING " + endpoint + "/system_stats (ComfyUI), then /health fallback";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
      let response = null, route = "";
      for (const candidate of ["/system_stats", "/health"]) {
        try {
          const attempt = await fetch(endpoint + candidate, { method:"GET", signal:controller.signal, headers:{ "Accept":"application/json" }, cache:"no-store" });
          if (attempt.ok) { response = attempt; route = candidate; break; }
          result.textContent = "ROUTE " + candidate + " REPLIED · HTTP " + attempt.status + " · TRYING FALLBACK";
        } catch (error) {
          if (error.name === "AbortError") throw error;
          result.textContent = "ROUTE " + candidate + " FAILED · TRYING FALLBACK";
        }
      }
      endpointResponds = !!response;
      result.textContent = response
        ? "API RESPONDS · " + route + " · HTTP " + response.status + " · MODEL WEIGHTS / WORKFLOW / INFERENCE NOT VERIFIED"
        : "NO SUPPORTED HEALTH ROUTE RESPONDED · COMFYUI /system_stats AND /health UNVERIFIED";
    } catch (error) {
      endpointResponds = false;
      result.textContent = error.name === "AbortError"
        ? "CHECK TIMEOUT · ENDPOINT UNVERIFIED"
        : "CHECK FAILED · CORS / NETWORK / WORKER UNAVAILABLE";
    } finally {
      clearTimeout(timeout);
      renderModel();
    }
  });
  function makeJob() {
    const prompt = panel.querySelector("#mc-prompt").value.trim();
    if (!prompt) { panel.querySelector("#mc-job-result").textContent = "JOB NOT CREATED · ADD A SHOT PROMPT FIRST"; return null; }
    const seedRaw = panel.querySelector("#mc-seed").value;
    return {
      schema: "magolamaq.video-job/v1",
      jobId: "mlq-" + Date.now().toString(36),
      createdAt: new Date().toISOString(),
      project: "MAGOLAMAQ STUDIO",
      model: { id:model().id, name:model().name, family:model().family, role:model().role },
      input: { type:"text-to-video", prompt, durationSeconds:Number(panel.querySelector("#mc-duration").value), aspectRatio:panel.querySelector("#mc-ratio").value, resolution:panel.querySelector("#mc-resolution").value, fps:24, seed:seedRaw===""?null:Number(seedRaw) },
      backend: { baseUrl:config().endpoint || null, healthCheck: endpointResponds?"responded":"unverified", inferenceVerified:false },
      fallback: { mode:config().fallback, used:false },
      dispatch: { status:"not-dispatched", reason:"Portable job manifest only; no worker API adapter is configured." },
      notes: ["This file is a portable job manifest, not a ready-to-run ComfyUI workflow graph.", "Model weights are not loaded in the browser.", "Endpoint reachability does not prove model availability or successful inference."]
    };
  }
  let latestJob = null;
  panel.querySelector("#mc-export").addEventListener("click", () => {
    latestJob = makeJob();
    if (!latestJob) return;
    const blob = new Blob([JSON.stringify(latestJob,null,2)], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download=latestJob.jobId+".json"; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    panel.querySelector("#mc-job-result").textContent = "MANIFEST EXPORTED · " + latestJob.jobId + " · EXECUTION NOT DISPATCHED";
  });
  panel.querySelector("#mc-copy").addEventListener("click", async () => {
    latestJob = makeJob();
    if (!latestJob) return;
    const result = panel.querySelector("#mc-job-result");
    try { await navigator.clipboard.writeText(JSON.stringify(latestJob,null,2)); result.textContent = "JOB JSON COPIED · EXECUTION NOT DISPATCHED"; }
    catch (_) { result.textContent = "CLIPBOARD UNAVAILABLE · USE CREATE PORTABLE JOB JSON"; }
  });
  panel.querySelector("#mc-endpoint").addEventListener("input", () => { endpointResponds=false; renderModel(); });
  renderModel();
})();