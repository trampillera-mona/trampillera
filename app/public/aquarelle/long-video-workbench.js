/* AQUARELLE Long Video Workbench — free/manual segment chaining and local WebM assembly. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const TARGET_SECONDS = 60;
  const SCENE_COUNT = 15;
  const MAX_FILE_BYTES = 200 * 1024 * 1024;
  const generatorUrl = "https://igorcsis.github.io/nifty-vid/";
  let state, busy = false, frameUrls = [];

  const key = () => "aquarelle-long-video-v1:" + (window.AquarelleMediaVault?.activeProjectId?.() || "unassigned");
  const blankScene = index => ({ index, prompt: "", assetId: "", duration: 0, continuityFrameId: "" });
  const say = (message, error = false) => {
    const el = $("longVideoStatus");
    if (el) { el.textContent = message; el.style.color = error ? "#b54d46" : ""; }
  };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(key()) || "null");
      state = saved && Array.isArray(saved.scenes) && saved.scenes.length === SCENE_COUNT
        ? saved : { sourceFrameId: "", scenario: "", scenes: Array.from({length: SCENE_COUNT}, (_, i) => blankScene(i)) };
    } catch {
      state = { sourceFrameId: "", scenario: "", scenes: Array.from({length: SCENE_COUNT}, (_, i) => blankScene(i)) };
    }
  }
  function save() {
    try { localStorage.setItem(key(), JSON.stringify(state)); } catch { say("Could not save the plan in browser storage. Export or copy your prompts.", true); }
    renderSummary();
  }
  const totalDuration = () => state.scenes.reduce((sum, scene) => sum + (Number(scene.duration) || 0), 0);
  const completeCount = () => state.scenes.filter(scene => scene.assetId).length;
  function renderSummary() {
    const total = totalDuration();
    const count = completeCount();
    if ($("longVideoProgress")) $("longVideoProgress").textContent = count + " / " + SCENE_COUNT + " clips imported";
    if ($("longVideoDuration")) $("longVideoDuration").textContent = total.toFixed(1) + " / " + TARGET_SECONDS + " sec";
    if ($("longVideoProgressBar")) $("longVideoProgressBar").style.width = Math.min(100, count / SCENE_COUNT * 100) + "%";
    if ($("longVideoExport")) $("longVideoExport").disabled = busy || count !== SCENE_COUNT || total < TARGET_SECONDS;
    if ($("longVideoSourceState")) $("longVideoSourceState").textContent = state.sourceFrameId ? "START FRAME SAVED" : "START FRAME REQUIRED";
    if ($("longVideoDownloadSource")) $("longVideoDownloadSource").disabled = !state.sourceFrameId;
  }
  async function getAsset(id) {
    await window.AquarelleMediaVault.ready();
    const asset = await window.AquarelleMediaVault.get(id);
    if (!asset) throw new Error("A saved media item is missing. Re-import it from the Media Vault.");
    return asset;
  }
  function renderScenes() {
    const host = $("longVideoScenes");
    if (!host) return;
    host.innerHTML = state.scenes.map((scene, index) => {
      const inputSource = index === 0
        ? (state.sourceFrameId ? "Use the saved start image" : "Upload the starting image above")
        : (state.scenes[index - 1].continuityFrameId ? "Previous scene's last frame is ready" : "Extract the previous scene's last frame first");
      return '<article class="lv-scene" data-scene-card="' + index + '">' +
        '<div class="lv-scene-head"><b>SCENE ' + String(index + 1).padStart(2, "0") + '</b><span class="lv-scene-meta">' + (scene.assetId ? esc((Number(scene.duration)||0).toFixed(2) + " sec · clip saved") : "Awaiting clip") + '</span></div>' +
        '<p class="lv-source">' + esc(inputSource) + '</p>' +
        '<label class="lv-label" for="lvPrompt' + index + '">Motion prompt</label>' +
        '<textarea id="lvPrompt' + index + '" data-prompt="' + index + '" rows="3" placeholder="Describe action, subject continuity, camera movement, lighting and the transition to the next scene…">' + esc(scene.prompt) + '</textarea>' +
        '<div class="lv-actions"><label class="btn lv-upload">Import generated clip<input type="file" accept="video/*" data-clip="' + index + '" hidden></label>' +
        '<button class="btn" type="button" data-copy="' + index + '"' + (scene.prompt.trim() ? "" : " disabled") + '>Copy prompt</button>' +
        (index < SCENE_COUNT - 1 ? '<button class="btn" type="button" data-frame="' + index + '"' + (scene.assetId ? "" : " disabled") + '>' + (scene.continuityFrameId ? "Refresh last frame" : "Extract last frame") + '</button>' : '') +
        (scene.assetId ? '<button class="btn" type="button" data-remove="' + index + '">Remove clip</button>' : '') + '</div>' +
        (scene.continuityFrameId ? '<p class="lv-ready">Continuity frame saved. Download it after opening this scene.</p><button class="btn lv-download" type="button" data-download-frame="' + index + '">Download frame for next scene</button>' : '') +
        '</article>';
    }).join("");
    renderSummary();
  }
  async function saveSource(file) {
    if (!file || !file.type.startsWith("image/")) throw new Error("Choose an image file for the first frame.");
    if (file.size > MAX_FILE_BYTES) throw new Error("The image exceeds the 200 MB per-file limit.");
    const id = await window.AquarelleMediaVault.importBlob(file, "long-video-start-" + file.name);
    state.sourceFrameId = id;
    save();
    say("Starting frame saved locally. It is not uploaded until you manually send it to the external generator.");
  }
  async function importClip(index, file) {
    if (!file || !file.type.startsWith("video/")) throw new Error("Choose a generated video clip.");
    if (file.size > MAX_FILE_BYTES) throw new Error("The clip exceeds the 200 MB per-file Media Vault limit.");
    const id = await window.AquarelleMediaVault.importBlob(file, "long-video-scene-" + String(index + 1).padStart(2, "0") + "-" + file.name);
    const asset = await getAsset(id);
    const duration = await readDuration(asset.blob);
    state.scenes[index].assetId = id;
    state.scenes[index].duration = duration;
    state.scenes[index].continuityFrameId = "";
    save();
    renderScenes();
    say("Scene " + (index + 1) + " imported. Measured duration: " + duration.toFixed(2) + " seconds.");
  }
  function readDuration(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => { const d = video.duration; URL.revokeObjectURL(url); Number.isFinite(d) && d > 0 ? resolve(d) : reject(new Error("The clip duration could not be read.")); };
      video.onerror = () => { URL.revokeObjectURL(url); reject(new Error("The browser could not read this video file or codec.")); };
      video.src = url;
    });
  }
  async function extractFrame(index) {
    const scene = state.scenes[index];
    if (!scene.assetId) throw new Error("Import this scene's video before extracting its last frame.");
    const asset = await getAsset(scene.assetId);
    const url = URL.createObjectURL(asset.blob);
    try {
      const video = document.createElement("video");
      video.muted = true; video.playsInline = true; video.preload = "auto";
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = resolve;
        video.onerror = () => reject(new Error("Could not decode this clip to extract a reference frame."));
        video.src = url;
      });
      await new Promise((resolve, reject) => {
        video.onseeked = resolve;
        video.onerror = () => reject(new Error("Could not seek to the final frame."));
        video.currentTime = Math.max(0, video.duration - 0.08);
      });
      const scale = Math.min(1, 1280 / video.videoWidth, 720 / video.videoHeight);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      canvas.getContext("2d", {alpha:false}).drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.9));
      if (!blob) throw new Error("The browser could not create the continuity frame.");
      const id = await window.AquarelleMediaVault.importBlob(blob, "long-video-scene-" + String(index + 1).padStart(2, "0") + "-last-frame.jpg");
      scene.continuityFrameId = id;
      save();
      renderScenes();
      say("Last frame extracted and saved. Download it, then use it as the image input for scene " + (index + 2) + ".");
    } finally { URL.revokeObjectURL(url); }
  }
  async function downloadSource() {
    if (!state.sourceFrameId) throw new Error("Upload the starting image first.");
    const asset = await getAsset(state.sourceFrameId);
    const ext = asset.type && asset.type.includes("png") ? "png" : "jpg";
    downloadBlob(asset.blob, "aquarelle-long-video-start-frame." + ext);
  }
  async function downloadFrame(index) {
    const id = state.scenes[index].continuityFrameId;
    if (!id) throw new Error("No continuity frame is saved for this scene.");
    const asset = await getAsset(id);
    downloadBlob(asset.blob, "aquarelle-scene-" + String(index + 1).padStart(2, "0") + "-last-frame.jpg");
  }
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }
  async function copyPrompt(index) {
    const prompt = state.scenes[index].prompt.trim();
    if (!prompt) throw new Error("Write the scene prompt first.");
    try { await navigator.clipboard.writeText(prompt); }
    catch {
      const field = $("lvPrompt" + index);
      field?.focus(); field?.select();
      throw new Error("Clipboard permission was denied. The prompt is selected; copy it manually.");
    }
    say("Scene " + (index + 1) + " prompt copied.");
  }
  function fitCanvas(ctx, video, canvas) {
    ctx.fillStyle = "#08090d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
    const width = video.videoWidth * scale, height = video.videoHeight * scale;
    ctx.drawImage(video, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  }
  async function exportSequence() {
    if (busy) return;
    const missing = state.scenes.findIndex(scene => !scene.assetId);
    if (missing !== -1) throw new Error("Import all 15 clips first. Missing scene " + (missing + 1) + ".");
    if (totalDuration() < TARGET_SECONDS) throw new Error("The imported clips total " + totalDuration().toFixed(2) + " seconds. Generate longer clips (about 4.2–4.5 seconds each) until at least 60 seconds are available.");
    if (!("MediaRecorder" in window) || !HTMLCanvasElement.prototype.captureStream) throw new Error("This browser does not support local sequence recording. Keep the clips and assemble them in a supported editor.");
    busy = true; renderSummary();
    const button = $("longVideoExport");
    if (button) button.textContent = "Recording sequence…";
    let audioContext, recorder, stream, videoUrl = "";
    const chunks = [];
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 854; canvas.height = 480;
      const ctx = canvas.getContext("2d", {alpha:false});
      const video = document.createElement("video");
      video.playsInline = true; video.preload = "auto"; video.crossOrigin = "anonymous";
      stream = canvas.captureStream(24);
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          audioContext = new AudioContextClass();
          await audioContext.resume();
          const source = audioContext.createMediaElementSource(video);
          const destination = audioContext.createMediaStreamDestination();
          source.connect(destination);
          source.connect(audioContext.destination);
          destination.stream.getAudioTracks().forEach(track => stream.addTrack(track));
        }
      } catch { /* Video-only export remains valid if audio capture is unavailable. */ }
      const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
      if (!mime) throw new Error("No supported WebM recording format was found in this browser.");
      recorder = new MediaRecorder(stream, {mimeType:mime, videoBitsPerSecond:1400000, audioBitsPerSecond:96000});
      recorder.ondataavailable = event => { if (event.data?.size) chunks.push(event.data); };
      const stopped = new Promise((resolve, reject) => { recorder.onstop = resolve; recorder.onerror = () => reject(new Error("Browser recording failed.")); });
      recorder.start(1000);
      let recordedSeconds = 0;
      for (let i = 0; i < state.scenes.length && recordedSeconds < TARGET_SECONDS; i++) {
        const asset = await getAsset(state.scenes[i].assetId);
        videoUrl = URL.createObjectURL(asset.blob);
        await new Promise((resolve, reject) => {
          video.onloadedmetadata = resolve;
          video.onerror = () => reject(new Error("Scene " + (i + 1) + " uses a video codec the browser cannot decode."));
          video.src = videoUrl;
        });
        const playFor = Math.min(video.duration, TARGET_SECONDS - recordedSeconds);
        fitCanvas(ctx, video, canvas);
        await new Promise((resolve, reject) => {
          let finished = false;
          const finish = () => { if (finished) return; finished = true; video.ontimeupdate = null; video.onended = null; resolve(); };
          const draw = () => {
            if (finished || video.paused || video.ended) return;
            fitCanvas(ctx, video, canvas);
            if (video.currentTime >= playFor) { video.pause(); finish(); return; }
            requestAnimationFrame(draw);
          };
          video.onended = finish;
          video.ontimeupdate = () => { if (video.currentTime >= playFor) { video.pause(); finish(); } };
          video.onerror = () => reject(new Error("Playback failed in scene " + (i + 1) + "."));
          video.play().then(() => requestAnimationFrame(draw)).catch(reject);
        });
        recordedSeconds += Math.min(playFor, video.currentTime || playFor);
        video.pause(); video.removeAttribute("src"); video.load();
        URL.revokeObjectURL(videoUrl); videoUrl = "";
        say("Recording local sequence: scene " + (i + 1) + " of " + SCENE_COUNT + " · " + recordedSeconds.toFixed(1) + " / 60 sec.");
      }
      if (recordedSeconds < TARGET_SECONDS - 0.25) throw new Error("Browser playback stopped early at " + recordedSeconds.toFixed(2) + " seconds; the sequence was not exported as a 60-second result.");
      recorder.stop();
      await stopped;
      const blob = new Blob(chunks, {type:mime});
      if (!blob.size) throw new Error("The browser produced an empty recording.");
      if (blob.size > MAX_FILE_BYTES) throw new Error("The final WebM exceeds the 200 MB local Media Vault limit; lower the source clip sizes and try again.");
      const id = await window.AquarelleMediaVault.importBlob(blob, "aquarelle-long-video-60sec.webm");
      downloadBlob(blob, "aquarelle-long-video-60sec.webm");
      say("Sequence exported as WebM and imported into the active project's local Media Vault. Actual source duration: " + totalDuration().toFixed(2) + " seconds. This is a real-time browser recording, not a frame-accurate lossless MP4 render.");
      const result = $("longVideoResult");
      if (result) result.textContent = "Saved to Media Vault (asset " + id.slice(0, 8) + "). WebM download started.";
    } finally {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (recorder && recorder.state !== "inactive") { try { recorder.stop(); } catch {} }
      if (stream) stream.getTracks().forEach(track => track.stop());
      if (audioContext) { try { await audioContext.close(); } catch {} }
      busy = false; renderSummary();
      if (button) button.textContent = "Assemble 60-second sequence · WebM";
    }
  }
  function bind() {
    $("longVideoScenario")?.addEventListener("input", event => { state.scenario = event.target.value; save(); });
    $("longVideoStartImage")?.addEventListener("change", async event => {
      try { await saveSource(event.target.files?.[0]); } catch (error) { say(error.message, true); }
      event.target.value = "";
    });
    $("longVideoScenes")?.addEventListener("input", event => {
      const index = Number(event.target.dataset.prompt);
      if (Number.isInteger(index) && state.scenes[index]) { state.scenes[index].prompt = event.target.value; save(); }
    });
    $("longVideoScenes")?.addEventListener("change", async event => {
      const index = Number(event.target.dataset.clip);
      if (Number.isInteger(index) && state.scenes[index]) {
        try { await importClip(index, event.target.files?.[0]); } catch (error) { say(error.message, true); }
        event.target.value = "";
      }
    });
    $("longVideoScenes")?.addEventListener("click", async event => {
      const button = event.target.closest("button");
      if (!button) return;
      try {
        if (button.dataset.copy !== undefined) await copyPrompt(Number(button.dataset.copy));
        if (button.dataset.frame !== undefined) await extractFrame(Number(button.dataset.frame));
        if (button.dataset.downloadFrame !== undefined) await downloadFrame(Number(button.dataset.downloadFrame));
        if (button.dataset.remove !== undefined) {
          const index = Number(button.dataset.remove);
          state.scenes[index].assetId = ""; state.scenes[index].duration = 0; state.scenes[index].continuityFrameId = "";
          save(); renderScenes(); say("Clip removed from this plan. The original file remains in the Media Vault.");
        }
      } catch (error) { say(error.message, true); }
    });
    $("longVideoDownloadSource")?.addEventListener("click", () => downloadSource().catch(error => say(error.message, true)));
    $("longVideoExport")?.addEventListener("click", () => exportSequence().catch(error => say(error.message, true)));
    $("longVideoReset")?.addEventListener("click", () => {
      if (!confirm("Reset this 60-second plan? Imported media will remain in the local Media Vault.")) return;
      state = {sourceFrameId:"", scenario:"", scenes:Array.from({length:SCENE_COUNT}, (_, i) => blankScene(i))};
      save(); renderScenes();
      if ($("longVideoScenario")) $("longVideoScenario").value = "";
      say("Plan reset. Media files were not deleted.");
    });
    $("longVideoOpenGenerator")?.addEventListener("click", () => window.open(generatorUrl, "_blank", "noopener,noreferrer"));
  }
  async function init() {
    if (!$("longVideoWorkbench")) return;
    load();
    if ($("longVideoScenario")) $("longVideoScenario").value = state.scenario || "";
    try { await window.AquarelleMediaVault.ready(); }
    catch { say("Local Media Vault is not ready. Refresh the studio and try again.", true); }
    renderScenes(); bind();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true}); else init();
})();