(() => {
  "use strict";
  const API = "/api/magolamaq/niftyvid";
  const SPACE = "https://cbensimon-wan2-2-fp8da-aoti-preview2.hf.space";
  const MAX_SOURCE = 10 * 1024 * 1024;
  const MAX_API_IMAGE = 8 * 1024 * 1024;
  const $ = id => document.getElementById(id);
  const state = {
    mode: "api",
    file: null,
    imageUrl: "",
    image: null,
    busy: false,
    controller: null,
    startedAt: 0,
    elapsedTimer: 0,
    resultUrl: "",
    resultBlob: null,
    recorder: null,
    localCancelled: false,
    animationFrame: 0
  };

  const stageOrder = ["validation","upload","submitted","queued","generating","output","completed"];
  const stageNames = {
    validation: "SOURCE VALIDATION",
    upload: "UPLOADING",
    submitted: "JOB SUBMITTED",
    queued: "QUEUED",
    generating: "GENERATING",
    output: "PROCESSING OUTPUT",
    completed: "COMPLETED",
    failed: "FAILED",
    cancelled: "CANCELLED"
  };

  function setMessage(message, tone) {
    $("statusMessage").textContent = message;
    const stateEl = $("jobState");
    stateEl.className = "state" + (tone === "good" ? " good" : tone === "bad" ? " bad" : "");
    if (tone === "good") stateEl.textContent = "COMPLETED";
    else if (tone === "bad") stateEl.textContent = "NOT COMPLETED";
    else stateEl.textContent = state.busy ? "RUNNING" : "READY";
    $("pipelineLabel").textContent = tone === "good" ? "COMPLETED" : tone === "bad" ? "FAILED" : (state.busy ? "IN PROGRESS" : "READY");
  }

  function setStage(stage, message) {
    const nodes = Array.from(document.querySelectorAll(".stage"));
    const currentIndex = stageOrder.indexOf(stage);
    nodes.forEach(node => {
      node.classList.remove("active","done","fail");
      const name = node.dataset.stage;
      if (name === stage) node.classList.add(stage === "failed" || stage === "cancelled" ? "fail" : stage === "completed" ? "done" : "active");
      else if (stage === "failed" && stageOrder.indexOf(name) >= 0 && stageOrder.indexOf(name) < currentIndex) node.classList.add("done");
      else if (stage === "cancelled" && stageOrder.indexOf(name) >= 0 && stageOrder.indexOf(name) < currentIndex) node.classList.add("done");
      else if (currentIndex >= 0 && stageOrder.indexOf(name) >= 0 && stageOrder.indexOf(name) < currentIndex) node.classList.add("done");
    });
    if (stage === "cancelled") $("pipeline").querySelector('[data-stage="cancelled"]').classList.add("fail");
    if (message) setMessage(message, stage === "failed" || stage === "cancelled" ? "bad" : stage === "completed" ? "good" : "");
  }

  function setBusy(busy) {
    state.busy = busy;
    $("generateButton").disabled = busy;
    $("cancelButton").disabled = !busy;
    $("generateButton").textContent = busy
      ? (state.mode === "api" ? "GENERATING · WAN 2.2…" : "RECORDING LOCAL PREVIEW…")
      : (state.mode === "api" ? "GENERATE VIDEO · WAN 2.2" : "RENDER LOCAL CANVAS PREVIEW");
    if (busy) {
      state.startedAt = performance.now();
      $("elapsed").textContent = "00:00.0";
      state.elapsedTimer = window.setInterval(() => {
        const seconds = Math.max(0, (performance.now() - state.startedAt) / 1000);
        $("elapsed").textContent = "00:" + seconds.toFixed(1).padStart(4,"0");
      }, 100);
    } else {
      window.clearInterval(state.elapsedTimer);
    }
  }

  function setMode(mode) {
    state.mode = mode;
    document.querySelectorAll("[data-mode]").forEach(button => button.classList.toggle("active", button.dataset.mode === mode));
    $("consentWrap").classList.toggle("hidden", mode !== "api");
    $("renderModeLabel").textContent = mode === "api" ? "API · WAN 2.2" : "LOCAL · CANVAS";
    $("generateButton").textContent = mode === "api" ? "GENERATE VIDEO · WAN 2.2" : "RENDER LOCAL CANVAS PREVIEW";
    $("statusMessage").textContent = mode === "api"
      ? "API mode selected. The public WAN 2.2 provider will be used after one-shot consent."
      : "Local Canvas Preview selected. This creates a simple browser motion preview, not an AI-generated WAN 2.2 video.";
  }

  function currentAspect() {
    const value = $("aspect").value;
    if (value === "9:16") return 9 / 16;
    if (value === "1:1") return 1;
    return 16 / 9;
  }

  function canvasSize() {
    const ratio = currentAspect();
    if (ratio > 1) return { width: 960, height: Math.round(960 / ratio) };
    return { width: Math.round(720 * ratio), height: 720 };
  }

  function drawCover(ctx, image, width, height, zoom, shift) {
    const iw = image.width || image.videoWidth;
    const ih = image.height || image.videoHeight;
    const scale = Math.max(width / iw, height / ih) * zoom;
    const sw = width / scale;
    const sh = height / scale;
    const sx = Math.max(0, Math.min(iw - sw, (iw - sw) / 2 + shift * (iw - sw) / 2));
    const sy = Math.max(0, Math.min(ih - sh, (ih - sh) / 2));
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(image,sx,sy,sw,sh,0,0,width,height);
  }

  function renderSourceCanvas() {
    if (!state.image) return;
    const canvas = $("previewCanvas");
    const size = canvasSize();
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    drawCover(ctx,state.image,canvas.width,canvas.height,1,0);
    canvas.style.display = "block";
    $("emptyStage").classList.add("hidden");
    $("resultVideo").style.display = "none";
  }

  async function prepareImage(file) {
    const bitmap = await createImageBitmap(file);
    const ratio = currentAspect();
    const sourceRatio = bitmap.width / bitmap.height;
    let sx = 0, sy = 0, sw = bitmap.width, sh = bitmap.height;
    if (sourceRatio > ratio) {
      sw = bitmap.height * ratio;
      sx = (bitmap.width - sw) / 2;
    } else {
      sh = bitmap.width / ratio;
      sy = (bitmap.height - sh) / 2;
    }
    const maxLong = ratio >= 1 ? 1280 : Math.round(1280 / ratio);
    const scale = Math.min(1, maxLong / Math.max(sw,sh));
    const width = Math.max(64,Math.round(sw * scale));
    const height = Math.max(64,Math.round(sh * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d").drawImage(bitmap,sx,sy,sw,sh,0,0,width,height);
    bitmap.close();
    let quality = 0.9;
    let blob = await new Promise(resolve => canvas.toBlob(resolve,"image/jpeg",quality));
    while (blob && blob.size > MAX_API_IMAGE && quality > 0.55) {
      quality -= 0.1;
      blob = await new Promise(resolve => canvas.toBlob(resolve,"image/jpeg",quality));
    }
    if (!blob || !blob.size) throw new Error("The browser could not prepare this image.");
    if (blob.size > MAX_API_IMAGE) throw new Error("The prepared image is still larger than the provider's 8 MB limit.");
    return blob;
  }

  function setSource(file) {
    if (!file) return;
    if (!["image/png","image/jpeg","image/webp"].includes(file.type)) {
      setMessage("Choose a PNG, JPG or WEBP image.", "bad");
      return;
    }
    if (file.size > MAX_SOURCE) {
      setMessage("Source image exceeds the 10 MB studio limit.", "bad");
      return;
    }
    state.file = file;
    if (state.imageUrl) URL.revokeObjectURL(state.imageUrl);
    state.imageUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      state.image = image;
      $("sourcePreview").src = state.imageUrl;
      $("sourcePreview").style.display = "block";
      $("sourceState").textContent = "SOURCE LOADED";
      renderSourceCanvas();
      updatePayload();
      setMessage("Source image loaded locally. It has not been uploaded.", "");
    };
    image.onerror = () => setMessage("The selected image could not be decoded.", "bad");
    image.src = state.imageUrl;
  }

  function config() {
    return {
      provider: "wan22",
      mode: state.mode,
      sourceImage: state.file ? { name: state.file.name, type: state.file.type, sizeBytes: state.file.size } : null,
      prompt: $("prompt").value.trim(),
      durationSec: Number($("duration").value),
      resolution: "provider-default-approx-720p",
      aspectRatio: $("aspect").value,
      model: "wan-2.2-i2v-a14b",
      negativePrompt: $("negativePrompt").value.trim(),
      fps: 16,
      inferenceSteps: Number($("steps").value),
      seed: $("seed").value.trim() === "" ? null : Number($("seed").value),
      audio: false
    };
  }

  function updatePayload() {
    $("payloadPreview").textContent = JSON.stringify(config(),null,2);
  }

  function findVideoUrl(value, depth) {
    if (depth > 6 || value == null) return "";
    if (typeof value === "string") {
      if (/^https?:\/\//i.test(value)) return value;
      if (value.startsWith("/")) return SPACE + "/gradio_api/file=" + value;
      return "";
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = findVideoUrl(item,depth+1);
        if (found) return found;
      }
      return "";
    }
    if (typeof value === "object") {
      if (typeof value.url === "string" && value.url) return value.url;
      if (typeof value.path === "string" && value.path) return SPACE + "/gradio_api/file=" + value.path;
      for (const key of ["video","file","data","output"]) {
        const found = findVideoUrl(value[key],depth+1);
        if (found) return found;
      }
    }
    return "";
  }

  function safeProviderUrl(raw) {
    if (!raw) throw new Error("The provider completed without returning a video URL.");
    const url = new URL(raw,SPACE);
    const allowed = url.protocol === "https:" &&
      (url.hostname === new URL(SPACE).hostname || url.hostname.endsWith(".hf.space") || url.hostname === "huggingface.co");
    if (!allowed) throw new Error("The provider returned a video URL on an unapproved host.");
    return url.href;
  }

  async function consumeSse(stream) {
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      buffer += decoder.decode(part.value,{stream:true}).replace(/\r\n/g,"\n");
      const events = buffer.split("\n\n");
      buffer = events.pop() || "";
      for (const raw of events) {
        let eventName = "message";
        const data = [];
        raw.split("\n").forEach(line => {
          if (line.startsWith("event:")) eventName = line.slice(6).trim();
          else if (line.startsWith("data:")) data.push(line.slice(5).trim());
        });
        if (!data.length) continue;
        const payloadText = data.join("\n");
        if (eventName === "error") {
          let message = payloadText;
          try { const parsed = JSON.parse(payloadText); if (typeof parsed === "string") message = parsed; } catch {}
          throw new Error(message || "The public Space reported a generation error.");
        }
        if (eventName === "estimation" || eventName === "queued" || eventName === "queue") {
          setStage("queued","WAN 2.2 job is waiting in the provider queue. Queue event received from the public Space.");
        }
        if (eventName === "generating") {
          setStage("generating","WAN 2.2 provider has started generation. Waiting for the completed result event.");
        }
        if (eventName === "complete") {
          let parsed;
          try { parsed = JSON.parse(payloadText); } catch { throw new Error("The provider returned malformed completion data."); }
          const url = safeProviderUrl(findVideoUrl(parsed,0));
          return url;
        }
      }
    }
    throw new Error("The provider stream closed before a completed video file was returned.");
  }

  async function retrieveVideo(providerUrl, signal) {
    const endpoint = API + "/video?url=" + encodeURIComponent(providerUrl);
    const response = await fetch(endpoint,{signal,cache:"no-store"});
    if (!response.ok) {
      let message = "Video retrieval failed (HTTP " + response.status + ").";
      try { const payload = await response.json(); if (payload.error) message = payload.error; } catch {}
      throw new Error(message);
    }
    const type = response.headers.get("content-type") || "";
    if (!type.startsWith("video/")) throw new Error("The returned file is not a video.");
    const blob = await response.blob();
    if (!blob.size || !blob.type.startsWith("video/")) throw new Error("The returned video file is empty or invalid.");
    return blob;
  }

  async function runApi() {
    if (!state.file) throw new Error("Select a source image first.");
    if ($("prompt").value.trim().length < 12) throw new Error("Write a motion prompt of at least 12 characters.");
    if (!$("consent").checked) throw new Error("External-processing consent is required for this generation.");
    setStage("validation","Checking the source image, prompt and WAN 2.2 parameters.");
    const prepared = await prepareImage(state.file);
    $("consent").checked = false;
    state.controller = new AbortController();
    setStage("upload","Uploading the prepared source image and submitting the job to the public WAN 2.2 Space.");
    const params = new URLSearchParams({
      prompt: $("prompt").value.trim(),
      duration_seconds: $("duration").value,
      steps: $("steps").value,
      negative_prompt: $("negativePrompt").value.trim(),
      filename: state.file.name || "aquarella-source.jpg"
    });
    if ($("seed").value.trim() !== "") params.set("seed",$("seed").value.trim());
    const response = await fetch(API + "/generate?" + params.toString(),{
      method:"POST",
      headers:{"Content-Type":"image/jpeg"},
      body:prepared,
      cache:"no-store",
      signal:state.controller.signal
    });
    if (!response.ok || !response.body) {
      let message = "WAN 2.2 request failed (HTTP " + response.status + ").";
      try { const payload = await response.json(); if (payload.error) message = payload.error; } catch {}
      throw new Error(message);
    }
    setStage("submitted","The adapter returned a live event stream. The WAN 2.2 job has been submitted.");
    const providerUrl = await consumeSse(response.body);
    setStage("output","Provider reported completion. Retrieving and validating the actual video file.");
    const blob = await retrieveVideo(providerUrl,state.controller.signal);
    showVideo(blob,"WAN 2.2 · REAL PROVIDER OUTPUT");
    setStage("completed","COMPLETED · A real video file was received from WAN 2.2 and validated. No synthetic output was substituted.");
  }

  function showVideo(blob,label) {
    if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
    state.resultBlob = blob;
    state.resultUrl = URL.createObjectURL(blob);
    const video = $("resultVideo");
    video.src = state.resultUrl;
    video.style.display = "block";
    $("previewCanvas").style.display = "none";
    $("emptyStage").classList.add("hidden");
    const ext = blob.type.includes("mp4") ? "mp4" : blob.type.includes("webm") ? "webm" : "video";
    $("downloadLink").href = state.resultUrl;
    $("downloadLink").download = "AQUARELLA-" + (label.includes("LOCAL") ? "LOCAL-PREVIEW" : "WAN22") + "-" + Date.now() + "." + ext;
    $("downloadLink").textContent = "↓ DOWNLOAD " + ext.toUpperCase();
    $("resultActions").classList.remove("hidden");
    $("renderModeLabel").textContent = label;
  }

  async function runLocalPreview() {
    state.localCancelled = false;
    if (!state.image) throw new Error("Select a source image first.");
    const canvas = $("previewCanvas");
    const size = canvasSize();
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    const stream = canvas.captureStream(24);
    const mimeOptions = ["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"];
    const mimeType = mimeOptions.find(type => MediaRecorder.isTypeSupported(type)) || "";
    if (!mimeType) throw new Error("This browser does not support local Canvas video recording.");
    const recorder = new MediaRecorder(stream,{mimeType});
    state.recorder = recorder;
    const chunks = [];
    recorder.ondataavailable = event => { if (event.data && event.data.size) chunks.push(event.data); };
    const finished = new Promise((resolve,reject) => {
      recorder.onerror = () => reject(new Error("The browser's local video recorder failed."));
      recorder.onstop = () => resolve(new Blob(chunks,{type:mimeType}));
    });
    $("emptyStage").classList.add("hidden");
    $("previewCanvas").style.display = "block";
    $("resultVideo").style.display = "none";
    recorder.start(250);
    const durationMs = Number($("duration").value) * 1000;
    const start = performance.now();
    const draw = now => {
      const progress = Math.min(1,(now-start)/durationMs);
      const zoom = 1 + progress * 0.075;
      const shift = Math.sin(progress * Math.PI * 2) * 0.12;
      drawCover(ctx,state.image,canvas.width,canvas.height,zoom,shift);
      if (progress < 1 && state.recorder === recorder) state.animationFrame = requestAnimationFrame(draw);
      else if (state.recorder === recorder && recorder.state !== "inactive") recorder.stop();
    };
    state.animationFrame = requestAnimationFrame(draw);
    const blob = await finished;
    stream.getTracks().forEach(track => track.stop());
    state.recorder = null;
    if (state.localCancelled) throw new DOMException("Local preview cancelled","AbortError");
    if (!blob.size) throw new Error("The browser returned an empty local preview file.");
    showVideo(blob,"LOCAL CANVAS PREVIEW · NOT AI");
    setStage("completed","LOCAL CANVAS PREVIEW COMPLETED · Browser-generated camera motion only. This is not WAN 2.2 inference.");
  }

  async function generate() {
    if (state.busy) return;
    setBusy(true);
    $("resultActions").classList.add("hidden");
    $("resultVideo").pause();
    $("resultVideo").removeAttribute("src");
    $("resultVideo").style.display = "none";
    $("previewCanvas").style.display = state.image ? "block" : "none";
    if (!state.image) $("emptyStage").classList.remove("hidden");
    $("pipeline").querySelectorAll(".stage").forEach(node => node.classList.remove("active","done","fail"));
    try {
      if (state.mode === "api") await runApi();
      else await runLocalPreview();
    } catch (error) {
      if (error && error.name === "AbortError") {
        setStage("cancelled","CLIENT REQUEST CANCELLED · The provider may continue processing the submitted job upstream.");
      } else {
        const message = error instanceof Error ? error.message : String(error);
        setStage("failed","GENERATION NOT COMPLETED · " + message + " · No video is claimed.");
      }
    } finally {
      state.controller = null;
      state.recorder = null;
      cancelAnimationFrame(state.animationFrame);
      setBusy(false);
      $("consent").checked = false;
      updatePayload();
    }
  }

  function cancel() {
    if (state.controller) state.controller.abort();
    if (state.recorder) state.localCancelled = true;
    if (state.recorder && state.recorder.state !== "inactive") state.recorder.stop();
    cancelAnimationFrame(state.animationFrame);
  }

  $("imageInput").addEventListener("change",event => setSource(event.target.files && event.target.files[0]));
  const dropzone = $("dropzone");
  ["dragenter","dragover"].forEach(name => dropzone.addEventListener(name,event => {
    event.preventDefault(); dropzone.classList.add("drag");
  }));
  ["dragleave","drop"].forEach(name => dropzone.addEventListener(name,event => {
    event.preventDefault(); dropzone.classList.remove("drag");
  }));
  dropzone.addEventListener("drop",event => {
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) setSource(file);
  });
  $("prompt").addEventListener("input",() => {
    $("promptCount").textContent = $("prompt").value.length + " / 1200";
    updatePayload();
  });
  $("negativePrompt").addEventListener("input",() => {
    $("negativeCount").textContent = $("negativePrompt").value.length + " / 500";
    updatePayload();
  });
  ["duration","aspect","steps","seed"].forEach(id => $(id).addEventListener("input",() => {
    if (id === "aspect") renderSourceCanvas();
    updatePayload();
  }));
  document.querySelectorAll("[data-prompt]").forEach(button => button.addEventListener("click",() => {
    $("prompt").value = button.dataset.prompt;
    $("prompt").dispatchEvent(new Event("input"));
  }));
  document.querySelectorAll("[data-negative]").forEach(button => button.addEventListener("click",() => {
    $("negativePrompt").value = button.dataset.negative;
    $("negativePrompt").dispatchEvent(new Event("input"));
  }));
  document.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click",() => setMode(button.dataset.mode)));
  $("generateButton").addEventListener("click",generate);
  $("cancelButton").addEventListener("click",cancel);
  $("clearResult").addEventListener("click",() => {
    if (state.resultUrl) URL.revokeObjectURL(state.resultUrl);
    state.resultUrl = ""; state.resultBlob = null;
    $("resultVideo").pause(); $("resultVideo").removeAttribute("src"); $("resultVideo").style.display = "none";
    $("resultActions").classList.add("hidden");
    $("emptyStage").classList.remove("hidden");
    if (state.image) renderSourceCanvas();
    $("renderModeLabel").textContent = state.mode === "api" ? "API · WAN 2.2" : "LOCAL · CANVAS";
    setMessage("Result cleared. Ready for another run.","");
    $("pipeline").querySelectorAll(".stage").forEach(node => node.classList.remove("active","done","fail"));
  });
  $("copyPayload").addEventListener("click",async() => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(config(),null,2));
      $("copyPayload").textContent = "COPIED";
      window.setTimeout(() => $("copyPayload").textContent = "COPY JSON",1500);
    } catch {
      $("copyPayload").textContent = "COPY NOT AVAILABLE";
    }
  });
  $("aspect").addEventListener("change",renderSourceCanvas);

  updatePayload();
  setMode("api");
  fetch(API + "/health",{cache:"no-store"})
    .then(response => response.ok ? response.json() : Promise.reject(new Error("health endpoint unavailable")))
    .then(data => {
      if (data.providerStatus === "AVAILABLE") {
        $("providerState").textContent = "WAN SPACE AVAILABLE";
        $("providerState").style.color = "var(--green)";
      } else {
        $("providerState").textContent = "PROVIDER " + data.providerStatus;
        $("providerState").style.color = "var(--amber)";
      }
    })
    .catch(() => {
      $("providerState").textContent = "PROVIDER NOT VERIFIED";
      $("providerState").style.color = "var(--amber)";
    });
})();
