/* AQUARELLE LOUIS Cinema Player 1.0 — real provider jobs, honest state, browser playback. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const TOKEN_KEY = "aquarelle-generation-session-token";
  const API = "/api/aquarelle/generation";
  let availability = null;
  let activeJobId = null;
  let pollTimer = null;
  let outputUrl = null;
  let outputBlob = null;
  let currentJob = null;

  const token = () => $("generationAccessToken")?.value || sessionStorage.getItem(TOKEN_KEY) || "";
  const headers = (json = false) => ({
    ...(json ? {"Content-Type":"application/json"} : {}),
    Authorization: "Bearer " + token()
  });
  function setStatus(message, state = "idle") {
    const el = $("aqCinemaStatus");
    if (!el) return;
    el.textContent = message;
    el.dataset.state = state;
  }
  function setEngine(message, state = "") {
    const el = $("aqCinemaEngineState");
    if (el) el.textContent = message;
    const header = el?.closest(".aq-player-live");
    if (header) header.dataset.engineState = state || "idle";
    const mirror = $("aqCinemaEngineStateMirror");
    if (mirror) {
      mirror.textContent = message;
      mirror.className = "aq-cinema-engine" + (state ? " is-" + state : "");
    }
  }
  function setWorkflow(step) {
    const order = ["idea","generation","preview","final"];
    document.querySelectorAll("[data-aq-step]").forEach(el => {
      const index = order.indexOf(el.dataset.aqStep);
      const current = order.indexOf(step);
      el.classList.toggle("is-active", index === current);
      el.classList.toggle("is-done", index >= 0 && index < current);
      el.classList.toggle("is-locked", index > current);
    });
  }
  function updatePlayerTime() {
    const video = $("aqCinemaVideo");
    const label = $("aqCinemaTime");
    const fill = $("aqCinemaTrackFill");
    if (!video || !label) return;
    const fmt = n => {
      if (!Number.isFinite(n)) return "00:00";
      const m = Math.floor(n / 60), s = Math.floor(n % 60);
      return String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0");
    };
    label.innerHTML = "";
    label.append(document.createTextNode(fmt(video.currentTime) + " "));
    const sep = document.createElement("i"); sep.textContent = "/"; label.append(sep);
    label.append(document.createTextNode(" " + fmt(video.duration)));
    if (fill) fill.style.width = video.duration > 0 ? Math.min(100, video.currentTime / video.duration * 100) + "%" : "0%";
    const format = $("aqCinemaFormat");
    if (format && video.videoWidth) format.textContent = video.videoWidth + " × " + video.videoHeight;
  }
  function clearOutput() {
    const video = $("aqCinemaVideo");
    if (video) { video.pause(); video.removeAttribute("src"); video.load(); }
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    outputUrl = null;
    outputBlob = null;
    $("aqCinemaPlayer")?.classList.remove("has-output");
    const download = $("aqCinemaDownload");
    if (download) download.hidden = true;
    const fill = $("aqCinemaTrackFill");
    if (fill) fill.style.width = "0%";
    if ($("aqCinemaTime")) $("aqCinemaTime").textContent = "00:00 / NO CLIP";
    if ($("aqCinemaFormat")) $("aqCinemaFormat").textContent = "16:9 · PLAYER";
  }
  async function refreshAvailability() {
    try {
      const response = await fetch(API + "/status", {cache:"no-store"});
      if (!response.ok) throw new Error("HTTP " + response.status);
      availability = await response.json();
      const video = availability.video || {};
      if (video.available) {
        setEngine("READY · " + (video.model || availability.provider || "VIDEO ENGINE"), "ready");
        $("aqCinemaGenerate").disabled = false;
        setStatus("Video engine is available. A generation request will be sent only after explicit approval.", "idle");
      } else {
        setEngine("ENGINE NOT CONFIGURED", "error");
        $("aqCinemaGenerate").disabled = true;
        setStatus(availability.note || "No video engine is currently configured. The player remains available for local preview.", "error");
      }
    } catch (error) {
      setEngine("STATUS UNAVAILABLE", "error");
      $("aqCinemaGenerate").disabled = true;
      setStatus("Could not verify the generation service: " + error.message, "error");
    }
  }
  async function readJob(id) {
    const response = await fetch(API + "/jobs/" + encodeURIComponent(id), {
      headers: headers(), cache:"no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Job status request failed: HTTP " + response.status);
    return data.job;
  }
  async function showCompleted(job) {
    setStatus("Provider completed the job. Retrieving the actual video file…", "working");
    const response = await fetch(API + "/jobs/" + encodeURIComponent(job.id) + "/download", {
      headers: headers(), cache:"no-store"
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "The completed output could not be retrieved.");
    }
    const blob = await response.blob();
    if (!blob.size) throw new Error("The provider returned an empty file.");
    if (!/^video\//i.test(blob.type)) throw new Error("The returned file is not a recognized video (" + (blob.type || "unknown type") + ").");
    clearOutput();
    outputBlob = blob;
    outputUrl = URL.createObjectURL(blob);
    const video = $("aqCinemaVideo");
    video.src = outputUrl;
    video.load();
    $("aqCinemaPlayer")?.classList.add("has-output");
    const download = $("aqCinemaDownload");
    if (download) {
      download.hidden = false;
      download.onclick = () => {
        const a = document.createElement("a");
        a.href = outputUrl;
        a.download = "aquarelle-cinema-" + String(job.id).slice(0,8) + (blob.type.includes("webm") ? ".webm" : ".mp4");
        a.click();
      };
    }
    $("aqCinemaFormat").textContent = blob.type.includes("webm") ? "WEBM · PREVIEW" : "MP4 · PREVIEW";
    $("aqCinemaImport").hidden = false;
    $("aqCinemaGenerate").disabled = !(availability?.video?.available);
    setWorkflow("preview");
    setStatus("Verified output received from the provider and loaded into LOUIS Cinema Player. Review the clip before any further production step.", "idle");
  }
  async function poll(id) {
    if (activeJobId !== id) return;
    try {
      const job = await readJob(id);
      currentJob = job;
      const providerStatus = job.providerStatus ? " · provider: " + job.providerStatus : "";
      if (job.status === "COMPLETED") {
        clearTimeout(pollTimer); pollTimer = null;
        await showCompleted(job);
        return;
      }
      if (job.status === "FAILED" || job.status === "CANCELLED") {
        clearTimeout(pollTimer); pollTimer = null;
        setWorkflow("generation");
        setStatus("Job " + job.status.toLowerCase() + (job.error ? ": " + job.error : ".") + providerStatus, "error");
        $("aqCinemaGenerate").disabled = !(availability?.video?.available);
        return;
      }
      setWorkflow("generation");
      setStatus("Real provider job " + job.status.toLowerCase() + providerStatus + ". Waiting for the next provider status check; no estimated percentage is shown.", "working");
      pollTimer = setTimeout(() => poll(id), 5000);
    } catch (error) {
      setStatus("Could not verify job status: " + error.message + ". The job may still be running; use Check status to retry.", "error");
      $("aqCinemaCheck").hidden = false;
    }
  }
  async function generate() {
    const prompt = $("aqCinemaPrompt").value.trim();
    if (prompt.length < 8) { setStatus("Describe the scene in at least 8 characters.", "error"); return; }
    if (!$("aqCinemaApproval").checked) { setStatus("Explicit approval is required before sending the prompt to the external provider.", "error"); return; }
    if (!token()) { setStatus("Enter the studio access token in Generation Studio first. The same session token is used here.", "error"); return; }
    $("aqCinemaGenerate").disabled = true;
    $("aqCinemaCheck").hidden = true;
    setWorkflow("generation");
    setStatus("Submitting a real video-generation request…", "working");
    try {
      const response = await fetch(API + "/jobs", {
        method:"POST",
        headers:headers(true),
        body:JSON.stringify({
          modality:"video",
          prompt,
          aspectRatio:$("aqCinemaAspect").value,
          duration:Number($("aqCinemaDuration").value),
          approveExternalProcessing:true
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Generation request failed: HTTP " + response.status);
      if (!data.job?.id) throw new Error("The service did not return a job identifier.");
      activeJobId = data.job.id;
      currentJob = data.job;
      clearOutput();
      setStatus("Job accepted by the provider. Waiting for verified execution status…", "working");
      poll(activeJobId);
    } catch (error) {
      setStatus(error.message, "error");
      $("aqCinemaGenerate").disabled = !(availability?.video?.available);
    }
  }
  function init() {
    if (!$("aqCinemaPlayer") || !$("aqCinemaVideo")) return;
    $("aqCinemaGenerate")?.addEventListener("click", generate);
    $("aqCinemaRefresh")?.addEventListener("click", refreshAvailability);
    $("aqCinemaCheck")?.addEventListener("click", () => {
      if (activeJobId) { $("aqCinemaCheck").hidden = true; poll(activeJobId); }
    });
    $("aqCinemaImport")?.addEventListener("click", async () => {
      try {
        if (!outputBlob) throw new Error("No verified output is loaded.");
        if (!window.AquarelleMediaVault?.importBlob) throw new Error("Media Vault is not ready. Refresh the page and try again.");
        await window.AquarelleMediaVault.ready();
        const ext = outputBlob.type.includes("webm") ? "webm" : "mp4";
        await window.AquarelleMediaVault.importBlob(outputBlob, "LOUIS Cinema " + new Date().toISOString().replace(/[:.]/g,"-") + "." + ext);
        setStatus("Video saved to the active project's local Media Vault. It is stored in this browser, not uploaded to the cloud.", "idle");
      } catch (error) { setStatus("Could not save to Media Vault: " + error.message, "error"); }
    });
    $("aqCinemaClear")?.addEventListener("click", () => {
      clearTimeout(pollTimer); pollTimer = null; activeJobId = null; currentJob = null;
      clearOutput(); setWorkflow("idea");
      setStatus("Player cleared. The original visual reference is restored; generated files are not deleted from the provider.", "idle");
      $("aqCinemaGenerate").disabled = !(availability?.video?.available);
    });
    const video = $("aqCinemaVideo");
    ["timeupdate","durationchange","loadedmetadata","seeked"].forEach(name => video.addEventListener(name, updatePlayerTime));
    window.addEventListener("pagehide", () => {
      clearTimeout(pollTimer);
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    });
    setWorkflow("idea");
    refreshAvailability();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, {once:true});
  else init();
})();
