/* AQUARELLE Generation Studio 1.0 — real provider requests, explicit approval and local asset import. */
(() => {
  "use strict";
  const TOKEN_KEY = "aquarelle-generation-session-token";
  const $ = id => document.getElementById(id);
  let availability = null, pollTimers = new Map();
  const status = (id, message, error = false) => {
    const el = $(id);
    if (el) { el.textContent = message; el.style.color = error ? "#e0a17f" : ""; }
  };
  const authToken = () => $("generationAccessToken")?.value || sessionStorage.getItem(TOKEN_KEY) || "";
  function headers() {
    const token = authToken();
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    return { "Content-Type": "application/json", Authorization: "Bearer " + token };
  }
  function setReadyState() {
    const image = availability?.image?.available, video = availability?.video?.available;
    if ($("imageEngineState")) $("imageEngineState").textContent = image ? "CONNECTED · " + availability.image.model : "NOT CONFIGURED";
    if ($("videoEngineState")) $("videoEngineState").textContent = video ? "CONNECTED · " + availability.video.model : "NOT CONFIGURED";
    if ($("imageGenerateButton")) $("imageGenerateButton").disabled = !image;
    if ($("videoGenerateButton")) $("videoGenerateButton").disabled = !video;
    const note = availability?.providerConfigured
      ? (availability.accessGateConfigured ? "Provider and studio access gate configured. Each job still requires explicit approval." : "Provider token exists, but the studio access gate is missing.")
      : "No generation provider token is configured on Render. The interface will not simulate generation.";
    status("generationGlobalStatus", note, !image && !video);
  }
  async function refreshStatus() {
    try {
      const response = await fetch("/api/aquarelle/generation/status", { cache: "no-store" });
      availability = await response.json();
      setReadyState();
    } catch (error) { status("generationGlobalStatus", "Could not read generation service status: " + error.message, true); }
  }
  async function createJob(modality) {
    const image = modality === "image";
    const prompt = $(image ? "imageGenerationPrompt" : "videoGenerationPrompt")?.value.trim() || "";
    const approved = $(image ? "imageExternalApproval" : "videoExternalApproval")?.checked === true;
    const statusId = image ? "imageGenerationStatus" : "videoGenerationStatus";
    if (prompt.length < 8) { status(statusId, "Write a more detailed prompt (at least 8 characters).", true); return; }
    if (!approved) { status(statusId, "Confirm that this prompt may be sent to the configured external provider.", true); return; }
    const button = $(image ? "imageGenerateButton" : "videoGenerateButton");
    button.disabled = true;
    status(statusId, "Submitting a real provider request…");
    try {
      const payload = {
        modality, prompt,
        aspectRatio: $(image ? "imageAspectRatio" : "videoAspectRatio").value,
        duration: image ? undefined : Number($("videoDuration").value),
        approveExternalProcessing: true
      };
      const response = await fetch("/api/aquarelle/generation/jobs", { method: "POST", headers: headers(), body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Generation request failed with HTTP " + response.status);
      if (!data.job?.id) throw new Error("The service did not return a job ID.");
      renderJob(data.job);
      pollJob(data.job.id, modality);
    } catch (error) {
      status(statusId, error.message, true);
      await refreshStatus();
    } finally { button.disabled = !(image ? availability?.image?.available : availability?.video?.available); }
  }
  function renderJob(job) {
    const image = job.modality === "image";
    const statusId = image ? "imageGenerationStatus" : "videoGenerationStatus";
    const result = $(image ? "imageGenerationResult" : "videoGenerationResult");
    if (!result) return;
    result.replaceChildren();
    const line = document.createElement("p");
    line.textContent = "Job " + job.id.slice(0, 8) + " · " + job.status + " · provider: " + job.providerStatus;
    result.append(line);
    if (job.error) { const error = document.createElement("p"); error.className = "notice"; error.textContent = job.error; result.append(error); }
    if (job.status === "COMPLETED" && job.outputUrl) {
      const media = document.createElement(image ? "img" : "video");
      media.src = job.outputUrl; media.controls = !image; media.alt = "Generated image";
      media.style.cssText = "display:block;max-width:100%;max-height:520px;margin-top:12px;border-radius:10px;background:#08090c";
      if (!image) { media.playsInline = true; media.preload = "metadata"; }
      result.append(media);
      const actions = document.createElement("div"); actions.className = "actions"; actions.style.marginTop = "12px";
      const importButton = document.createElement("button"); importButton.className = "btn primary"; importButton.textContent = "Import to active project";
      importButton.addEventListener("click", () => importJob(job).catch(error => status(statusId, "Import failed: " + error.message, true)));
      const download = document.createElement("a"); download.className = "btn"; download.href = "/api/aquarelle/generation/jobs/" + job.id + "/download"; download.textContent = "Download file";
      download.addEventListener("click", event => {
        event.preventDefault();
        fetch(download.href, { headers: headers() }).then(response => { if (!response.ok) throw new Error("Download failed: HTTP " + response.status); return response.blob(); })
          .then(blob => { const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "aquarelle-generated-" + job.id.slice(0, 8); a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); })
          .catch(error => status(statusId, error.message, true));
      });
      actions.append(importButton, download); result.append(actions);
      status(statusId, "Provider returned a completed output. Review it, then import it into the active project.");
    } else status(statusId, job.status === "FAILED" ? "Generation failed." : "Generation is " + job.status.toLowerCase() + ". Checking provider status…", job.status === "FAILED");
  }
  async function importJob(job) {
    const response = await fetch("/api/aquarelle/generation/jobs/" + job.id + "/download", { headers: headers() });
    if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error || "Could not retrieve generated media."); }
    const blob = await response.blob();
    if (!blob.size || blob.size > 200 * 1024 * 1024) throw new Error("Generated file is empty or exceeds the local 200 MB media limit.");
    if (!window.AquarelleMediaVault?.importBlob) throw new Error("Local Media Vault is not ready. Refresh the page and try again.");
    const ext = blob.type.includes("png") ? "png" : blob.type.includes("jpeg") ? "jpg" : blob.type.includes("webp") ? "webp" : blob.type.includes("mp4") ? "mp4" : "webm";
    await window.AquarelleMediaVault.importBlob(blob, "aquarelle-generated-" + job.modality + "-" + job.id.slice(0, 8) + "." + ext);
    status(job.modality === "image" ? "imageGenerationStatus" : "videoGenerationStatus", "Imported into the active project in this browser.");
  }
  async function pollJob(id, modality) {
    const statusId = modality === "image" ? "imageGenerationStatus" : "videoGenerationStatus";
    try {
      const response = await fetch("/api/aquarelle/generation/jobs/" + id, { headers: headers(), cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not check job status.");
      renderJob(data.job);
      if (["COMPLETED", "FAILED", "CANCELLED"].includes(data.job.status)) { pollTimers.delete(id); await refreshStatus(); return; }
      pollTimers.set(id, setTimeout(() => pollJob(id, modality), 5000));
    } catch (error) { status(statusId, "Status check failed: " + error.message, true); }
  }
  function init() {
    $("imageGenerateButton")?.addEventListener("click", () => createJob("image"));
    $("videoGenerateButton")?.addEventListener("click", () => createJob("video"));
    $("generationAccessToken")?.addEventListener("change", () => sessionStorage.setItem(TOKEN_KEY, $("generationAccessToken").value));
    if ($("generationAccessToken")) $("generationAccessToken").value = sessionStorage.getItem(TOKEN_KEY) || "";
    $("generationRefresh")?.addEventListener("click", refreshStatus);
    refreshStatus();
    window.addEventListener("pagehide", () => { for (const timer of pollTimers.values()) clearTimeout(timer); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true }); else init();
})();
