/* MAGOLAMAQ · WAN 2.1 public demo handoff.
 * No API token, no hidden upload, no claim of in-studio inference.
 * The user manually transfers the source image and prompt to the public Space.
 */
(() => {
  "use strict";
  const SPACE_URL = "https://huggingface.co/spaces/multimodalart/wan2-1-fast";
  function init() {
    const desk=document.getElementById("magolamaq-video-desk");
    if(!desk||desk.dataset.wan21Ready==="true")return;
    desk.dataset.wan21Ready="true";
    const anchor=desk.querySelector(".mvd-wan-panel");
    if(!anchor)return;
    const style=document.createElement("style");
    style.textContent=`
      .mvd-wan21-panel{display:none}
      .mvd-wan21-panel .mvd-wan21-actions{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0}
      .mvd-wan21-panel .mvd-wan21-note{color:#aab8c2;font:12px/1.6 Inter,system-ui}
      .mvd-wan21-panel .mvd-wan21-status{padding:12px;margin-top:10px;border:1px solid #52616b;background:#0a1118;color:#c7d6df;font:11px/1.6 'JetBrains Mono',monospace;overflow-wrap:anywhere}
      .mvd-wan21-panel .mvd-wan21-status[data-state="ok"]{border-color:#2d806b;color:#9de0c8}
      .mvd-wan21-panel .mvd-wan21-status[data-state="error"]{border-color:#98534b;color:#ffb8aa}
      .mvd-wan21-panel .mvd-wan21-link{display:inline-flex;align-items:center;padding:11px 14px;border:1px solid #4b8791;color:#b9f1f5;text-decoration:none;font-weight:700}
    `;
    document.head.append(style);
    const panel=document.createElement("section");
    panel.className="mvd-panel mvd-wan21-panel";
    panel.hidden=true;
    panel.innerHTML=`
      <div class="mvd-panel-head"><div><span class="section-kicker">PUBLIC HUGGING FACE DEMO · WAN 2.1</span><h3>Wan 2.1 Fast · CausVid · Image-to-Video</h3></div><span class="mvd-mini-state">PUBLIC DEMO · MANUAL HANDOFF</span></div>
      <p class="mvd-wan21-note">This route uses the public community Space. No Hugging Face API token is requested or stored. MAGOLAMAQ does not upload files automatically: you manually download the selected image, open the public generator, upload it there and paste your scene prompt. Queue availability and generation success are controlled by the Space.</p>
      <div class="mvd-wan21-actions">
        <a class="mvd-wan21-link" href="${SPACE_URL}" target="_blank" rel="noopener noreferrer">OPEN PUBLIC WAN 2.1 GENERATOR ↗</a>
        <button class="secondary" id="mvd-wan21-download-source" type="button">DOWNLOAD SELECTED IMAGE</button>
        <button class="secondary" id="mvd-wan21-copy-prompt" type="button">COPY SCENE PROMPT</button>
      </div>
      <div class="mvd-wan21-status" id="mvd-wan21-detail" data-state="ok">PUBLIC HANDOFF READY · NO TOKEN REQUIRED · NO FILE HAS BEEN UPLOADED.</div>
      <p class="mvd-wan21-note">After generation, download the result from Hugging Face and import it into MAGOLAMAQ Media / Timeline for review. The public handoff does not automatically return the video to this studio or apply the TRAMPILLERA MEDIA watermark. Import and watermarking remain separate steps.</p>
    `;
    anchor.insertAdjacentElement("afterend",panel);
    const $=id=>panel.querySelector("#"+id);
    const modelSelect=desk.querySelector("#mvd-model");
    const show=()=>{const active=modelSelect?.value==="wan-2.1-fast";panel.hidden=!active;panel.style.display=active?"block":"none";};
    modelSelect?.addEventListener("change",show);show();
    $("mvd-wan21-download-source").addEventListener("click",()=>{
      const file=desk.querySelector("#mvd-file")?.files?.[0];
      if(!file){$("mvd-wan21-detail").textContent="NO SOURCE IMAGE SELECTED · CHOOSE AN IMAGE FIRST."; $("mvd-wan21-detail").dataset.state="error";return;}
      const url=URL.createObjectURL(file),a=document.createElement("a");
      a.href=url;a.download=file.name||"wan21-source-image.png";document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
      $("mvd-wan21-detail").textContent="SOURCE IMAGE DOWNLOADED TO YOUR DEVICE · UPLOAD IT MANUALLY TO THE PUBLIC SPACE.";
      $("mvd-wan21-detail").dataset.state="ok";
    });
    $("mvd-wan21-copy-prompt").addEventListener("click",async()=>{
      const prompt=desk.querySelector("#mvd-prompt")?.value?.trim()||"";
      if(!prompt){$("mvd-wan21-detail").textContent="SCENE PROMPT IS EMPTY · WRITE THE MOTION DESCRIPTION FIRST."; $("mvd-wan21-detail").dataset.state="error";return;}
      try{await navigator.clipboard.writeText(prompt);$("mvd-wan21-detail").textContent="SCENE PROMPT COPIED · PASTE IT INTO THE PUBLIC WAN 2.1 SPACE."; $("mvd-wan21-detail").dataset.state="ok";}
      catch{$("mvd-wan21-detail").textContent="CLIPBOARD ACCESS BLOCKED · SELECT AND COPY THE PROMPT MANUALLY FROM THE SCENE FIELD."; $("mvd-wan21-detail").dataset.state="error";}
    });
  }
  if(document.getElementById("magolamaq-video-desk"))init();
  else new MutationObserver((records,observer)=>{if(document.getElementById("magolamaq-video-desk")){observer.disconnect();init();}}).observe(document.body,{childList:true,subtree:true});
})();
