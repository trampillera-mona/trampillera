/* AQUARELLE Character Performance — MuseTalk 1.5 Gradio adapter. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const SPACE = "henrybit/musetalk-1-5";
  const MAX_MEDIA = 80 * 1024 * 1024;
  const MAX_AUDIO = 20 * 1024 * 1024;
  let busy = false, outputUrl = "";
  const status = (message, error = false) => {
    const node = $("lipSyncStatus");
    if (node) { node.textContent = message; node.style.borderLeftColor = error ? "#b54d46" : "#8f7acb"; }
  };
  const mediaTypeOk = file => file && (file.type.startsWith("image/") || file.type.startsWith("video/"));
  const getInputs = () => {
    const handoff = window.AquarelleSceneMedia || {};
    let media = $("lipSyncMediaInput").files?.[0] || null;
    let audio = $("lipSyncAudioInput").files?.[0] || null;
    if (!media && handoff.getVideo?.()) media = new File([handoff.getVideo()], "aquarelle-scene.mp4", { type: handoff.getVideo().type || "video/mp4" });
    if (!audio && handoff.getAudio?.()) audio = new File([handoff.getAudio()], "aquarelle-dialogue.wav", { type: "audio/wav" });
    return { media, audio };
  };
  async function run() {
    if (busy) return;
    const { media, audio } = getInputs();
    if (!mediaTypeOk(media)) return status("Select a valid image or video, or generate a scene above first.", true);
    if (!audio || !audio.type.startsWith("audio/")) return status("Select a dialogue audio file or generate character voices above first.", true);
    if (media.size > MAX_MEDIA || audio.size > MAX_AUDIO) return status("Input exceeds the safety limit: media 80 MB, audio 20 MB.", true);
    if (!$("lipSyncExternalConsent").checked) return status("Approve external processing before sending media to the public GPU Space.", true);
    busy = true; $("lipSyncGenerate").disabled = true;
    try {
      status("Loading the Gradio client and connecting to MuseTalk 1.5…");
      const { Client, handle_file } = await import("https://cdn.jsdelivr.net/npm/@gradio/client@2.8.0/dist/index.min.js");
      const client = await Client.connect(SPACE);
      status("Uploading the reference and driving audio to the public ZeroGPU queue…");
      const job = client.submit("/generate", [
        handle_file(audio), handle_file(media), 0,
        Number($("lipSyncMargin").value), $("lipSyncBlend").value, 90, 90
      ]);
      for await (const message of job) {
        if (message.type === "status") {
          const queue = message.position != null ? " · queue position " + message.position : "";
          status("MuseTalk: " + (message.stage || message.status || "processing") + queue);
        }
      }
      const result = await job.result();
      const output = result?.data?.[0];
      const url = typeof output === "string" ? output : output?.url || output?.path;
      if (!url) throw new Error("MuseTalk returned no video file. No output was imported.");
      status("Retrieving and validating the lip-synced video…");
      const response = await fetch(url);
      if (!response.ok) throw new Error("Could not retrieve provider output (HTTP " + response.status + ").");
      const blob = await response.blob();
      if (!blob.size || !(blob.type.startsWith("video/") || url.toLowerCase().endsWith(".mp4"))) throw new Error("Provider output is empty or is not a video.");
      const videoBlob = blob.type.startsWith("video/") ? blob : new Blob([blob], { type: "video/mp4" });
      if (outputUrl) URL.revokeObjectURL(outputUrl);
      outputUrl = URL.createObjectURL(videoBlob);
      const host = $("lipSyncResult"); host.replaceChildren();
      const video = document.createElement("video");
      video.controls = true; video.playsInline = true; video.src = outputUrl;
      const save = document.createElement("button");
      save.className = "btn primary"; save.type = "button"; save.textContent = "Import lip-synced scene to Media Vault";
      save.addEventListener("click", async () => {
        try {
          if (!window.AquarelleMediaVault) throw new Error("Media Vault is not available in this session.");
          await window.AquarelleMediaVault.ready();
          await window.AquarelleMediaVault.importBlob(videoBlob, "aquarelle-musetalk-lipsync-" + Date.now() + ".mp4");
          status("Verified video file imported into the active project's local Media Vault.");
        } catch (error) { status("Import failed: " + error.message, true); }
      });
      host.append(video, save);
      status("MuseTalk returned a video file. Review face identity, lip alignment and audio sync before using it.");
    } catch (error) {
      status("Lip-sync did not complete: " + (error?.message || String(error)) + ". No placeholder output was created.", true);
    } finally { busy = false; $("lipSyncGenerate").disabled = false; }
  }
  function bindReferenceDropZone() {
    const zone = $("lipSyncMediaDropZone"), input = $("lipSyncMediaInput");
    if (!zone || !input) return;
    const valid = file => file && (file.type.startsWith("image/") || file.type.startsWith("video/"));
    const attach = file => {
      if (!valid(file)) return status("Drop a supported image or video file.", true);
      if (file.size > MAX_MEDIA) return status("Reference media exceeds the 80 MB limit.", true);
      try {
        const transfer = new DataTransfer(); transfer.items.add(file); input.files = transfer.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      } catch { status("This browser could not attach the dropped file. Use the file picker instead.", true); }
    };
    zone.addEventListener("click", () => input.click());
    zone.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); input.click(); }
    });
    ["dragenter", "dragover"].forEach(type => zone.addEventListener(type, event => {
      event.preventDefault(); event.stopPropagation(); zone.classList.add("is-dragover");
    }));
    ["dragleave", "dragend"].forEach(type => zone.addEventListener(type, event => {
      event.preventDefault(); event.stopPropagation(); zone.classList.remove("is-dragover");
    }));
    zone.addEventListener("drop", event => {
      event.preventDefault(); event.stopPropagation(); zone.classList.remove("is-dragover");
      attach([...(event.dataTransfer?.files || [])].find(valid));
    });
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (file) status("Reference selected: " + file.name + ". Approve external processing before generating.");
    });
  }
  function init() {
    if (!$("characterPerformancePanel")) return;
    $("lipSyncGenerate").addEventListener("click", run);\n    bindReferenceDropZone();
    status("MuseTalk 1.5 adapter loaded. Generate dialogue above, then run lip-sync here.");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true }); else init();
})();
