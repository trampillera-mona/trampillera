/* AQUARELLE Scene Studio — local media staging; external engines disabled pending verified JARVISER routing. */
(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const MAX_IMAGE=8*1024*1024;
  let sourceFile=null,previewUrl="";
  window.AquarelleSceneMedia={getVideo:()=>null,getAudio:()=>null};
  const say=(message,error=false)=>{const el=$("sceneStudioStatus");if(el){el.textContent=message;el.style.color=error?"#b54d46":"";}};
  function bindDrop(zoneId,inputId){
    const zone=$(zoneId),input=$(inputId);if(!zone||!input)return;
    zone.addEventListener("click",()=>input.click());
    zone.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();input.click();}});
    zone.addEventListener("dragover",e=>{e.preventDefault();zone.classList.add("is-dragover");});
    zone.addEventListener("dragleave",()=>zone.classList.remove("is-dragover"));
    zone.addEventListener("drop",e=>{e.preventDefault();zone.classList.remove("is-dragover");const file=[...(e.dataTransfer?.files||[])].find(f=>f.type.startsWith("image/"));if(!file)return say("Drop an image file.",true);const dt=new DataTransfer();dt.items.add(file);input.files=dt.files;input.dispatchEvent(new Event("change",{bubbles:true}));});
  }
  function init(){
    if(!$("sceneStudioPanel"))return;
    bindDrop("sceneImageDropZone","sceneImageInput");
    $("sceneImageInput").addEventListener("change",e=>{
      sourceFile=e.target.files?.[0]||null;if(!sourceFile)return;
      if(!/^image\/(png|jpeg|webp)$/.test(sourceFile.type)||sourceFile.size>MAX_IMAGE){sourceFile=null;return say("Choose PNG, JPEG or WebP up to 8 MB.",true);}
      if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(sourceFile);
      const host=$("sceneSourcePreview");host.replaceChildren();const img=document.createElement("img");img.src=previewUrl;img.alt="Selected starting frame";img.style.cssText="max-width:100%;max-height:280px;object-fit:contain;border-radius:12px";host.append(img);
      say("Image loaded locally. JARVISER provider discovery is separate; no external upload has occurred.");
    });
    $("sceneAddDialogue")?.addEventListener("click",()=>say("Dialogue scripting is available in the project notes. Audio synthesis is disabled until a non-Hugging-Face voice provider is verified."));
    $("sceneGenerateVideo")?.addEventListener("click",()=>say("Video generation is paused: the previous provider has been removed and no alternative video adapter has passed a real execution test. Use Generation Combination Lock to inspect eligible routes.",true));
    $("sceneGenerateVoice")?.addEventListener("click",()=>say("Voice generation is paused until JARVISER verifies a non-Hugging-Face audio provider.",true));
    if($("sceneGenerateVideo"))$("sceneGenerateVideo").disabled=true;
    if($("sceneGenerateVoice"))$("sceneGenerateVoice").disabled=true;
    say("Local image staging is ready. External video and audio generation are disabled pending verified provider routing.");
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
