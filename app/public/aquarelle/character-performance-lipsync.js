/* AQUARELLE Character Performance — external lip-sync disabled pending verified provider routing. */
(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const status=(message,error=false)=>{const el=$("lipSyncStatus");if(el){el.textContent=message;el.style.borderLeftColor=error?"#b54d46":"#8f7acb";}};
  function init(){
    if(!$("characterPerformancePanel"))return;
    const button=$("lipSyncGenerate");
    if(button){button.disabled=true;button.addEventListener("click",()=>status("Lip-sync is paused. Hugging Face/MuseTalk has been removed; no alternative adapter is verified yet.",true));}
    status("External lip-sync adapter disabled. Reference files remain local; no upload or provider call is made.");
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
