/* AQUARELLE Scene Generation Studio — image-to-video + character dialogue. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const MAX_IMAGE = 8 * 1024 * 1024;
  const VIDEO_SPACE = "zerogpu-aoti/wan2-2-fp8da-aoti-faster";
  const VOICE_OPTIONS = [
    ["af_heart","Heart · female / US"],["af_bella","Bella · female / US"],["af_nicole","Nicole · female / US"],
    ["af_sarah","Sarah · female / US"],["af_sky","Sky · female / US"],["am_michael","Michael · male / US"],
    ["am_fenrir","Fenrir · male / US"],["am_puck","Puck · male / US"],["bf_emma","Emma · female / UK"],
    ["bf_isabella","Isabella · female / UK"],["bm_george","George · male / UK"],["bm_fable","Fable · male / UK"]
  ];
  let sourceFile = null, outputUrl = "", generatedVideo = null, generatedDialogueAudio = null, busy = false;
  window.AquarelleSceneMedia = { getVideo: () => generatedVideo, getAudio: () => generatedDialogueAudio };
  const say = (message, error = false) => {
    const el = $("sceneStudioStatus");
    if (el) { el.textContent = message; el.style.color = error ? "#b54d46" : ""; }
  };
  const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function populateVoices() {
    document.querySelectorAll("[data-scene-voice]").forEach(select => {
      const selected = select.value;
      select.innerHTML = VOICE_OPTIONS.map(([id,label]) => '<option value="'+id+'">'+label+'</option>').join("");
      if (VOICE_OPTIONS.some(([id]) => id === selected)) select.value = selected;
    });
  }
  function addDialogue(speaker = "Character", text = "") {
    const host = $("sceneDialogueRows");
    if (!host || host.children.length >= 8) return;
    const row = document.createElement("div");
    row.className = "scene-dialogue-row";
    row.innerHTML = '<div class="field"><label>Character / narrator</label><input data-speaker maxlength="60" value="'+escape(speaker)+'" placeholder="Character name"></div><div class="field"><label>Voice</label><select data-scene-voice></select></div><div class="field scene-line-text"><label>Dialogue / narration</label><textarea data-line maxlength="1200" rows="2" placeholder="What does this character say?">'+escape(text)+'</textarea></div><button class="btn" type="button" data-remove-line aria-label="Remove dialogue line">Remove</button>';
    host.append(row); populateVoices();
    row.querySelector("[data-remove-line]").addEventListener("click", () => row.remove());
  }
  function assignDroppedFile(input, file) {
    if (!input || !file) return;
    try {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      input.files = transfer.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    } catch (error) {
      say("This browser could not attach the dropped file. Use the file picker instead.", true);
    }
  }
  function bindImageDropZone(zoneId, inputId, accept) {
    const zone = $(zoneId), input = $(inputId);
    if (!zone || !input) return;
    const valid = file => file && (accept === "image"
      ? file.type.startsWith("image/") && /^(image\/(png|jpeg|webp))$/.test(file.type)
      : (file.type.startsWith("image/") || file.type.startsWith("video/")));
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
      const file = [...(event.dataTransfer?.files || [])].find(valid);
      if (!file) return say(accept === "image" ? "Drop a PNG, JPEG or WebP image (up to 8 MB)." : "Drop a supported image or video file.", true);
      assignDroppedFile(input, file);
    });
  }
  function showImage(file) {
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    outputUrl = URL.createObjectURL(file);
    const preview = $("sceneSourcePreview");
    preview.replaceChildren();
    const img = document.createElement("img");
    img.src = outputUrl; img.alt = "Selected starting frame";
    img.style.cssText = "max-width:100%;max-height:280px;object-fit:contain;border-radius:12px";
    preview.append(img);
  }
  async function loadGradio() {
    say("Connecting to the public Wan 2.2 image-to-video engine…");
    const { Client, handle_file } = await import("https://cdn.jsdelivr.net/npm/@gradio/client@2.8.0/dist/index.min.js");
    return { Client, handle_file };
  }
  async function generateVideo() {
    if (busy) return;
    if (!sourceFile) return say("Choose a starting image first.", true);
    if (!sourceFile.type.startsWith("image/") || sourceFile.size > MAX_IMAGE) return say("Use PNG, JPEG or WebP up to 8 MB.", true);
    const prompt = $("sceneMotionPrompt").value.trim();
    if (prompt.length < 12) return say("Describe the motion and camera in at least 12 characters.", true);
    if (!$("sceneExternalConsent").checked) return say("Confirm that the image and prompt may be sent to the public Hugging Face GPU Space.", true);
    busy = true; $("sceneGenerateVideo").disabled = true;
    try {
      const { Client, handle_file } = await loadGradio();
      say("Connecting to Wan 2.2. The public GPU may need 1–2 minutes to wake.");
      const app = await Client.connect(VIDEO_SPACE, { events: ["status", "data"] });
      say("Image and prompt are being sent to the public GPU queue. Do not close this tab.");
      const submission = app.submit("/generate_video", [
        handle_file(sourceFile), prompt, 6,
        "blurry, distorted face, extra limbs, duplicate subject, flicker, text, watermark",
        Number($("sceneVideoDuration").value), 1, 1, 42, true
      ]);
      // @gradio/client submit() returns an async iterator, not a Python-style
      // Job with result(). The final prediction arrives in a "data" event.
      let finalOutput = null;
      let completed = false;
      for await (const message of submission) {
        if (message.type === "status") {
          const stage = message.stage || message.status || "processing";
          const position = message.position != null ? " · queue position " + message.position : "";
          say("Wan 2.2 status: " + stage + position);
          if (stage === "error" || message.success === false) {
            throw new Error(message.message || "Wan 2.2 reported a queue or generation error.");
          }
          if (stage === "complete") completed = true;
        } else if (message.type === "data") {
          finalOutput = message.data;
        }
      }
      if (!finalOutput) throw new Error(completed
        ? "Wan 2.2 completed without returning output data."
        : "Wan 2.2 queue ended without a completed result.");
      const result = { data: finalOutput };
      const videoData = result?.data?.find(item => item && (item.url || item.path));
      if (!videoData) throw new Error("Wan 2.2 completed without a downloadable video result.");
      const url = videoData.url || videoData.path;
      const response = await fetch(url);
      if (!response.ok) throw new Error("Could not retrieve the generated video file (HTTP " + response.status + ").");
      const blob = await response.blob();
      if (!blob.size || !blob.type.startsWith("video/")) throw new Error("The provider result is empty or is not a video.");
      generatedVideo = blob;
      const localUrl = URL.createObjectURL(blob);
      const host = $("sceneVideoResult"); host.replaceChildren();
      const video = document.createElement("video");
      video.controls = true; video.playsInline = true; video.src = localUrl;
      video.style.cssText = "display:block;width:100%;max-height:460px;background:#111;border-radius:12px";
      host.append(video);
      const save = document.createElement("button");
      save.className = "btn primary"; save.type = "button"; save.textContent = "Import video to active project";
      save.addEventListener("click", async () => {
        try {
          await window.AquarelleMediaVault.ready();
          await window.AquarelleMediaVault.importBlob(generatedVideo, "aquarelle-wan22-scene-" + Date.now() + ".mp4");
          say("Generated video imported into the active project's local Media Vault.");
        } catch (error) { say("Video import failed: " + error.message, true); }
      });
      host.append(save);
      say("Video generated by Wan 2.2 and received. Review it before importing.");
    } catch (error) {
      say("Video generation did not complete: " + (error?.message || String(error)) + ". Try again later or switch to another verified provider adapter.", true);
    } finally { busy = false; $("sceneGenerateVideo").disabled = false; }
  }
  async function requestSpeech(text, voice) {
    const response = await fetch("/api/aquarelle/scene-studio/tts", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voice, speed: Number($("sceneVoiceSpeed").value) })
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "Voice provider returned HTTP " + response.status);
    }
    const blob = await response.blob();
    if (!blob.size || !blob.type.startsWith("audio/")) throw new Error("The voice provider returned no audio.");
    return blob;
  }
  async function generateDialogue() {
    const rows = [...document.querySelectorAll(".scene-dialogue-row")];
    const lines = rows.map(row => ({
      speaker: row.querySelector("[data-speaker]").value.trim() || "Narrator",
      voice: row.querySelector("[data-scene-voice]").value,
      text: row.querySelector("[data-line]").value.trim()
    })).filter(line => line.text);
    if (!lines.length) return say("Add at least one spoken line.", true);
    if (lines.length > 8) return say("A scene is limited to eight dialogue lines in this first build.", true);
    $("sceneGenerateVoice").disabled = true;
    try {
      const chunks = [];
      for (let i = 0; i < lines.length; i++) {
        say("Generating voice " + (i + 1) + " of " + lines.length + " · " + lines[i].speaker + "…");
        const blob = await requestSpeech(lines[i].text, lines[i].voice);
        const array = await blob.arrayBuffer();
        chunks.push({ speaker: lines[i].speaker, voice: lines[i].voice, buffer: array, blob });
      }
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error("Web Audio is not supported by this browser.");
      const context = new AudioContextClass();
      const decoded = [];
      for (const chunk of chunks) decoded.push(await context.decodeAudioData(chunk.buffer.slice(0)));
      const rate = decoded[0].sampleRate;
      const channels = 1;
      const pause = Math.round(rate * 0.32);
      const length = decoded.reduce((sum, item) => sum + item.length, 0) + pause * (decoded.length - 1);
      const merged = context.createBuffer(channels, length, rate);
      const target = merged.getChannelData(0);
      let offset = 0;
      decoded.forEach((item, i) => {
        const source = item.getChannelData(0);
        target.set(source, offset); offset += source.length + (i < decoded.length - 1 ? pause : 0);
      });
      const wav = encodeWav(merged);
      await context.close();
      const file = new Blob([wav], { type: "audio/wav" });
      generatedDialogueAudio = file;
      const host = $("sceneDialogueResult"); host.replaceChildren();
      const audio = document.createElement("audio"); audio.controls = true; audio.src = URL.createObjectURL(file); audio.style.width = "100%";
      const info = document.createElement("p"); info.className = "video-note"; info.textContent = lines.map(line => line.speaker + " · " + line.voice).join("  |  ");
      const save = document.createElement("button"); save.className = "btn primary"; save.textContent = "Import dialogue WAV to active project";
      save.addEventListener("click", async () => {
        try { await window.AquarelleMediaVault.ready(); await window.AquarelleMediaVault.importBlob(file, "aquarelle-scene-dialogue-" + Date.now() + ".wav"); say("Dialogue WAV imported into the active project's Media Vault. Add it to Audio 1 in Video Studio."); }
        catch (error) { say("Audio import failed: " + error.message, true); }
      });
      host.append(audio, info, save);
      say("Character dialogue synthesized and assembled into one WAV file. Add it to the audio track in Video Studio.");
    } catch (error) {
      say("Voice generation failed: " + error.message, true);
    } finally { $("sceneGenerateVoice").disabled = false; }
  }
  function encodeWav(buffer) {
    const samples = buffer.getChannelData(0), bytes = new ArrayBuffer(44 + samples.length * 2), view = new DataView(bytes);
    const write = (offset, value) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };
    write(0,"RIFF"); view.setUint32(4,36+samples.length*2,true); write(8,"WAVE"); write(12,"fmt "); view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,1,true); view.setUint32(24,buffer.sampleRate,true); view.setUint32(28,buffer.sampleRate*2,true); view.setUint16(32,2,true); view.setUint16(34,16,true); write(36,"data"); view.setUint32(40,samples.length*2,true);
    for (let i=0;i<samples.length;i++) { const s=Math.max(-1,Math.min(1,samples[i])); view.setInt16(44+i*2,s<0?s*0x8000:s*0x7fff,true); }
    return bytes;
  }
  function init() {
    if (!$("sceneStudioPanel")) return;
    // Bind the visible drop target as well as the file input.
    bindImageDropZone("sceneImageDropZone", "sceneImageInput", "image");
    $("sceneImageInput").addEventListener("change", event => {
      sourceFile = event.target.files?.[0] || null;
      if (!sourceFile) return;
      if (!sourceFile.type.startsWith("image/") || sourceFile.size > MAX_IMAGE) { sourceFile = null; say("Choose PNG, JPEG or WebP up to 8 MB.", true); return; }
      showImage(sourceFile); say("Starting frame selected. It remains in this browser until you approve external generation.");
    });
    $("sceneAddDialogue").addEventListener("click", () => addDialogue());
    $("sceneGenerateVideo").addEventListener("click", generateVideo);
    $("sceneGenerateVoice").addEventListener("click", generateDialogue);
    addDialogue("Narrator", "");
    addDialogue("Character 1", "");
    say("Choose an image, describe motion, and add dialogue. Video and voice use separate public free engines.");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true }); else init();
})();
