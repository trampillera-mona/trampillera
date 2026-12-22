/* MAGOLAMAQ · WAN 2.2 I2V adapter.
 * UI and request routing stay inside MAGOLAMAQ. Inference runs on the public HF Space.
 * Each generation requires explicit one-shot external-processing consent.
 */
(() => {
  "use strict";
  const MODEL_ID = "magolamaq-wan22-i2v";
  const HF_SPACE_BASE = "https://cbensimon-wan2-2-fp8da-aoti-preview2.hf.space";
  let busy = false;

  const css = document.createElement("style");
  css.textContent =
    ".mvd-nifty-panel{display:block!important;visibility:visible!important;opacity:1!important}" +
    ".mvd-nifty-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px 0}" +
    ".mvd-nifty-grid label{display:grid;gap:6px;color:#aab8c2;font:10px Inter,system-ui;letter-spacing:.08em}" +
    ".mvd-nifty-grid input{width:100%;min-width:0;padding:10px;border:1px solid #4b6470;border-radius:5px;background:#0b1118;color:#edf4f7}" +
    ".mvd-nifty-consent{display:flex;align-items:flex-start;gap:9px;padding:12px;border:1px solid #80643b;background:#211b12;color:#f0d9ae;font:12px/1.55 Inter,system-ui}" +
    ".mvd-nifty-consent input{margin-top:3px;flex:0 0 auto}" +
    ".mvd-nifty-status{padding:12px;margin-top:12px;border:1px solid #40505d;background:#0a1118;color:#c1d4e0;font:11px/1.55 'JetBrains Mono',monospace;overflow-wrap:anywhere}" +
    ".mvd-nifty-status[data-state=\"ok\"]{border-color:#2d806b;color:#9de0c8}" +
    ".mvd-nifty-status[data-state=\"error\"]{border-color:#98534b;color:#ffb8aa}" +
    ".mvd-nifty-result{margin-top:14px}.mvd-nifty-result video{width:100%;max-height:440px;background:#05080b;object-fit:contain}" +
    ".mvd-nifty-download{display:inline-flex;margin-top:10px;padding:10px 13px;border:1px solid #4b8791;color:#b9f1f5;text-decoration:none;font-weight:700}" +
    ".mvd-output-generate{display:flex;justify-content:flex-end;margin:14px 0}.mvd-output-generate button{width:100%;max-width:420px;padding:15px 18px;border:1px solid #54b9c2;border-radius:5px;background:linear-gradient(110deg,#16454b,#17616a);color:#e6ffff;font:700 12px Inter,system-ui;letter-spacing:.07em;cursor:pointer}.mvd-output-generate button:disabled{opacity:.55;cursor:wait}" +
    "@media(max-width:700px){.mvd-nifty-grid{grid-template-columns:1fr}}";
  document.head.append(css);

  const status = (el, message, state = "") => {
    el.textContent = message;
    el.dataset.state = state;
  };

  function init() {
    const desk = document.getElementById("magolamaq-video-desk");
    if (!desk || desk.dataset.magolamaqWan22Ready === "true") return;
    const model = desk.querySelector("#mvd-model");
    const anchor = desk.querySelector("#mvd-prompt")?.closest(".mvd-panel") || desk.querySelector(".mvd-wan-panel");
    if (!anchor) return;
    desk.dataset.magolamaqWan22Ready = "true";

    if (model && !model.querySelector('option[value="' + MODEL_ID + '"]')) {
      const option = document.createElement("option");
      option.value = MODEL_ID;
      option.textContent = "NIFTYVID · WAN 2.2 I2V";
      model.append(option);
    }

    const panel = document.createElement("section");
    panel.className = "mvd-panel mvd-nifty-panel";
    panel.hidden = false;
    panel.innerHTML =
      '<div class="mvd-panel-head"><div><span class="section-kicker">IN-STUDIO ADAPTER · WAN 2.2</span><h3>NIFTYVID · WAN 2.2 Image-to-Video</h3></div><span class="mvd-mini-state">PUBLIC GPU · NO API KEY</span></div>' +
      '<p class="mvd-note">NiftyVid public GPU adapter: select a still image, describe its motion, then receive the MP4 here. The image and prompt are sent to the public Hugging Face Space for GPU inference. Render does not run the model locally. Free GPU availability and queue times are controlled by the provider.</p>' +
      '<div class="mvd-nifty-grid"><label>VIDEO LENGTH · SECONDS<input id="mvd-nifty-duration" type="number" min="0.5" max="4.5" step="0.1" value="3.5"></label><label>INFERENCE STEPS<input id="mvd-nifty-steps" type="number" min="1" max="12" step="1" value="6"></label></div>' +
      '<label class="mvd-nifty-consent"><input id="mvd-nifty-consent" type="checkbox"><span><b>Approve external processing for this generation.</b><br>The selected image and motion prompt will be uploaded to the public WAN 2.2 Space. Consent resets after each attempt. Do not send confidential or sensitive images.</span></label>' +
      '<button class="mvd-nifty-generate" id="mvd-nifty-generate" type="button">▶ GENERATE VIDEO · NIFTYVID WAN 2.2</button>' +
      '<div class="mvd-nifty-status" id="mvd-nifty-status">READY · NO IMAGE OR PROMPT HAS BEEN UPLOADED.</div>' +
      '<div class="mvd-nifty-result" id="mvd-nifty-result"></div>';
    panel.style.display = "block";
    anchor.insertAdjacentElement("afterend", panel);

    const outputPanel = desk.querySelector(".mvd-output-panel");
    const outputProgress = outputPanel?.querySelector(".mvd-progress");
    const outputAction = document.createElement("div");
    outputAction.className = "mvd-output-generate";
    outputAction.innerHTML = '<button type="button" id="mvd-output-generate">▶ GENERATE VIDEO · WAN 2.2</button>';
    if (outputPanel && outputProgress) outputPanel.insertBefore(outputAction, outputProgress);

    const $ = id => panel.querySelector("#" + id);
    const generateButton = panel.querySelector("#mvd-nifty-generate");
    const show = () => {
      panel.hidden = false;
      panel.style.display = "block";
      if (model) model.value = MODEL_ID;
      const detail = desk.querySelector("#mvd-wan-detail");
      if (detail) detail.textContent = "MAGOLAMAQ WAN 2.2 I2V SELECTED · PUBLIC GPU · ONE-SHOT CONSENT REQUIRED";
    };

    generateButton.addEventListener("click", generate);
    const outputGenerate = desk.querySelector("#mvd-output-generate");
    outputGenerate?.addEventListener("click", () => {
      if (!$("mvd-nifty-consent").checked) {
        status($("mvd-nifty-status"), "CONSENT REQUIRED · REVIEW AND APPROVE EXTERNAL PROCESSING BELOW.", "error");
        $("mvd-nifty-consent").focus();
        panel.scrollIntoView({behavior:"smooth", block:"center"});
        return;
      }
      generateButton.click();
    });

    async function generate() {
      if (busy) return;
      const file = desk.querySelector("#mvd-file")?.files?.[0];
      const prompt = desk.querySelector("#mvd-prompt")?.value?.trim() || "";
      if (!file) {
        status($("mvd-nifty-status"), "JOB NOT STARTED · SELECT A SOURCE IMAGE FIRST.", "error");
        return;
      }
      if (!prompt) {
        status($("mvd-nifty-status"), "JOB NOT STARTED · WRITE A MOTION PROMPT FIRST.", "error");
        return;
      }
      if (!$("mvd-nifty-consent").checked) {
        status($("mvd-nifty-status"), "JOB NOT STARTED · EXPLICIT EXTERNAL-PROCESSING CONSENT IS REQUIRED.", "error");
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        status($("mvd-nifty-status"), "IMAGE TOO LARGE · MAXIMUM 8 MB.", "error");
        return;
      }

      const duration = Math.max(0.5, Math.min(4.5, Number($("mvd-nifty-duration").value) || 3.5));
      const steps = Math.max(1, Math.min(12, Math.round(Number($("mvd-nifty-steps").value) || 6)));
      $("mvd-nifty-consent").checked = false;
      busy = true;
      generateButton.disabled = true;
      generateButton.textContent = "GENERATING · MAGOLAMAQ WAN 2.2…";
      $("mvd-render-state").textContent = "WAN 2.2 · JOB SUBMITTED";
      $("mvd-progress-title").textContent = "NIFTYVID · CONNECTING TO PUBLIC GPU";
      $("mvd-progress-detail").textContent = "Image upload and queue submission started after consent.";
      status($("mvd-nifty-status"), "UPLOADING IMAGE · SUBMITTING WAN 2.2 JOB…");
      $("mvd-nifty-result").replaceChildren();

      const messages = [
        "UPLOADING IMAGE TO THE PUBLIC SPACE…",
        "WAITING IN THE SHARED GPU QUEUE…",
        "WARMING WAN 2.2 WEIGHTS…",
        "GENERATING VIDEO FRAMES…",
        "ASSEMBLING THE MP4 RESULT…"
      ];
      let messageIndex = 0;
      const timer = window.setInterval(() => {
        messageIndex = Math.min(messageIndex + 1, messages.length - 1);
        status($("mvd-nifty-status"), messages[messageIndex]);
        $("mvd-progress-detail").textContent = messages[messageIndex];
      }, 9000);

      try {
        const query = new URLSearchParams({
          prompt,
          duration_seconds: String(duration),
          steps: String(steps),
          filename: file.name || "source-image"
        });
        const response = await fetch("/api/magolamaq/niftyvid/generate?" + query.toString(), {
          method: "POST",
          headers: { "Content-Type": file.type },
          body: file,
          cache: "no-store"
        });
        if (!response.ok || !response.body) {
          let message = response.status + " " + response.statusText;
          try {
            const payload = await response.json();
            if (payload?.error) message = payload.error;
          } catch {}
          throw new Error(message);
        }

        const videoUrl = await consumeSse(response.body);
        const video = document.createElement("video");
        video.controls = true;
        video.playsInline = true;
        video.preload = "metadata";
        video.src = videoUrl;
        const link = document.createElement("a");
        link.className = "mvd-nifty-download";
        link.href = videoUrl;
        link.download = "magolamaq-wan22-" + Date.now() + ".mp4";
        link.textContent = "↓ DOWNLOAD WAN 2.2 MP4";
        $("mvd-nifty-result").replaceChildren(video, link);
        $("mvd-output-monitor").replaceChildren(video.cloneNode(true), link.cloneNode(true));
        status($("mvd-nifty-status"), "GENERATION COMPLETED · VIDEO URL RECEIVED · MP4 PREVIEW READY.", "ok");
        $("mvd-render-state").textContent = "WAN 2.2 OUTPUT RECEIVED";
        $("mvd-progress-title").textContent = "NIFTYVID · VIDEO FILE RECEIVED";
        $("mvd-progress-detail").textContent = "Provider returned a playable file URL. Download is available.";
        $("mvd-job-state").textContent = "WAN 2.2 GENERATION COMPLETED · PROVIDER FILE URL RECEIVED";
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        status($("mvd-nifty-status"), "GENERATION NOT COMPLETED · " + message + " · NO OUTPUT CLAIMED.", "error");
        $("mvd-render-state").textContent = "WAN 2.2 GENERATION FAILED";
        $("mvd-progress-title").textContent = "NIFTYVID · GENERATION NOT COMPLETED";
        $("mvd-progress-detail").textContent = message;
        $("mvd-job-state").textContent = "GENERATION NOT COMPLETED · " + message;
      } finally {
        window.clearInterval(timer);
        busy = false;
        generateButton.disabled = false;
        generateButton.textContent = "▶ GENERATE VIDEO · NIFTYVID WAN 2.2";
      }
    }

    show();
  }

  async function consumeSse(stream) {
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
      const events = buffer.split("\n\n");
      buffer = events.pop() || "";
      for (const raw of events) {
        let name = "message";
        const data = [];
        for (const line of raw.split("\n")) {
          if (line.startsWith("event:")) name = line.slice(6).trim();
          else if (line.startsWith("data:")) data.push(line.slice(5).trim());
        }
        if (!data.length) continue;
        const valueText = data.join("\n");
        if (name === "error") {
          let message = valueText;
          try { const parsed = JSON.parse(valueText); if (typeof parsed === "string") message = parsed; } catch {}
          throw new Error(message || "The provider reported an error.");
        }
        if (name === "complete") {
          let payload;
          try { payload = JSON.parse(valueText); } catch { throw new Error("Provider returned malformed result data."); }
          const candidates = Array.isArray(payload) ? payload.slice(0, 2) : [];
          let url = "";
          const findFileUrl = value => {
            if (!value) return "";
            if (typeof value === "string") return value;
            if (Array.isArray(value)) {
              for (const item of value) { const found = findFileUrl(item); if (found) return found; }
              return "";
            }
            if (typeof value !== "object") return "";
            if (typeof value.url === "string" && value.url) return value.url;
            if (typeof value.path === "string" && value.path) return HF_SPACE_BASE + "/gradio_api/file=" + value.path;
            for (const key of ["video", "file", "data"]) {
              const found = findFileUrl(value[key]); if (found) return found;
            }
            return "";
          };
          for (const candidate of candidates) {
            url = findFileUrl(candidate);
            if (url) break;
          }
          if (url && !/^https?:\\/\\//i.test(url)) url = HF_SPACE_BASE + "/gradio_api/file=" + url;
          if (!url) throw new Error("Generation finished, but the provider returned no video URL.");
          const parsedUrl = new URL(url, HF_SPACE_BASE);
          if (parsedUrl.protocol !== "https:" || !(parsedUrl.hostname === "hf.space" || parsedUrl.hostname.endsWith(".hf.space") || parsedUrl.hostname === "huggingface.co")) {
            throw new Error("Provider returned an unexpected video host; refusing the link.");
          }
          return parsedUrl.href;
        }
      }
    }
    throw new Error("Connection closed before a completed video event was received.");
  }

  if (document.getElementById("magolamaq-video-desk")) init();
  else new MutationObserver((records, observer) => {
    if (document.getElementById("magolamaq-video-desk")) {
      observer.disconnect();
      init();
    }
  }).observe(document.body, { childList: true, subtree: true });
})();
