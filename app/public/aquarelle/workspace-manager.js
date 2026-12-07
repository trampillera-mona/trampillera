/* AQUARELLE Workspace Manager 1.0 — real module panels, local layouts and detachable browser windows. */
(() => {
  "use strict";
  const KEY="aquarelle-workspaces-v1";
  const $=id=>document.getElementById(id);
  const MODULES=[
    ["overview","Creative Desk"],["projects","My Projects"],["director","LOUIS Director"],
    ["video","Video Studio"],["image","Image Studio"],["generation","Generation Studio"],["production","Production Desk"],["script","Script Room"],
    ["storyboard","Storyboard"],["characters","Characters & Worlds"],["animation","Animation"],
    ["virtual","Virtual Production"],["audio","Audio Studio"],["editor","Video Editor"],
    ["converter","Media Converter"],["assets","Asset Library"],["publishing","Publishing"],
    ["beauty","Beauty & Fashion"],["settings","Engines & Settings"],["openlab","Open Technology Lab"],["compute","Global Compute Exchange"]
  ];
  const presets={
    editing:{name:"Editing Desk",panels:[{id:"video",x:1,y:1,w:68,h:67},{id:"assets",x:70,y:1,w:28,h:37},{id:"script",x:70,y:40,w:28,h:28},{id:"storyboard",x:1,y:70,w:48,h:28}]},
    director:{name:"Director Desk",panels:[{id:"director",x:1,y:1,w:48,h:43},{id:"script",x:51,y:1,w:47,h:43},{id:"storyboard",x:1,y:46,w:48,h:51},{id:"characters",x:51,y:46,w:47,h:51}]},
    media:{name:"Media Manager",panels:[{id:"assets",x:1,y:1,w:58,h:96},{id:"video",x:60,y:1,w:38,h:58},{id:"projects",x:60,y:61,w:38,h:36}]},
    compact:{name:"Compact Desk",panels:[{id:"video",x:1,y:1,w:98,h:58},{id:"assets",x:1,y:61,w:48,h:36},{id:"script",x:51,y:61,w:48,h:36}]}
  };
  let active=false, stage=null, placeholders=new Map(), panels=new Map(), saved={};
  const moduleLabel=id=>MODULES.find(x=>x[0]===id)?.[1]||id;
  function readSaved(){try{const v=JSON.parse(localStorage.getItem(KEY)||"{}");return v&&typeof v==="object"?v:{};}catch{return {};}}
  function writeSaved(){try{localStorage.setItem(KEY,JSON.stringify(saved));return true;}catch{return false;}}
  function status(message,error=false){const el=$("wmStatus");if(el){el.textContent=message;el.style.borderLeftColor=error?"#d58b65":"var(--amber)";}}
  function setStageStatus(){const el=$("wmStageStatus");if(el)el.textContent=panels.size+" module panel(s) · "+(saved.currentName||"Unsaved layout");const empty=$("wmStageEmpty");if(empty)empty.style.display=panels.size?"none":"grid";}
  function restoreModule(id){const section=document.getElementById(id),placeholder=placeholders.get(id);if(section&&placeholder?.parentNode){placeholder.parentNode.insertBefore(section,placeholder);placeholder.remove();}placeholders.delete(id);panels.delete(id);}
  function restoreAll(){[...panels.keys()].forEach(restoreModule);if(stage)stage.replaceChildren($("wmStageEmpty"));active=false;}
  function saveCurrent(){
    if(!active)return false;
    const list=[];
    panels.forEach((panel,id)=>{
      const r=panel.getBoundingClientRect(),s=stage.getBoundingClientRect();
      const minimized=panel.classList.contains("minimized");const savedHeight=minimized&&panel.dataset.oldHeight?parseFloat(panel.dataset.oldHeight):r.height;list.push({id,x:Math.max(0,Math.round((r.left-s.left)/s.width*100)),y:Math.max(0,Math.round((r.top-s.top)/s.height*100)),w:Math.min(100,Math.round(r.width/s.width*100)),h:Math.min(100,Math.round(savedHeight/s.height*100)),minimized});
    });
    saved.current={panels:list};saved.currentName=$("wmLayoutName")?.value.trim()||"My Studio";
    const ok=writeSaved();setStageStatus();if(ok)status("Workspace layout saved locally in this browser.");else status("Browser storage could not save this layout.",true);return ok;
  }
  function popout(id){
    const url=new URL(location.href);url.searchParams.set("aquarelle-detached",id);
    const win=window.open(url.toString(),"aquarelle-"+id,"popup=yes,width=1100,height=800");
    if(!win)status("The browser blocked the new window. Allow pop-ups for this site and try again.",true);
    else status(moduleLabel(id)+" opened in a separate browser window. Move it to another monitor.");
  }
  function makePanel(id,layout={}){
    const section=document.getElementById(id);if(!section||id==="workspace"||panels.has(id))return;
    const placeholder=document.createComment("AQUARELLE workspace return point: "+id);
    section.parentNode.insertBefore(placeholder,section);placeholders.set(id,placeholder);
    const panel=document.createElement("article");panel.className="wm-window";panel.dataset.module=id;
    panel.style.left=(layout.x??4)+"%";panel.style.top=(layout.y??4)+"%";panel.style.width=(layout.w??48)+"%";panel.style.height=(layout.h??44)+"%";if(layout.minimized){panel.dataset.oldHeight=(layout.h??44)+"%";panel.classList.add("minimized");}
    const head=document.createElement("header");head.className="wm-window-head";
    const title=document.createElement("span");title.className="wm-window-title";title.textContent=moduleLabel(id);
    const actions=document.createElement("div");actions.className="wm-window-actions";
    const action=(label,tip,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.title=tip;b.addEventListener("click",e=>{e.stopPropagation();fn();});return b;};
    actions.append(action("↗","Open in separate window",()=>popout(id)),action("—","Minimize / restore",()=>{panel.classList.toggle("minimized");if(panel.classList.contains("minimized"))panel.dataset.oldHeight=panel.style.height;else if(panel.dataset.oldHeight)panel.style.height=panel.dataset.oldHeight;saveCurrent();}),action("×","Remove from workspace",()=>{restoreModule(id);setStageStatus();saveCurrent();}));
    head.append(title,actions);
    const body=document.createElement("div");body.className="wm-window-body";
    panel.append(head,body);stage.append(panel);body.append(section);
    section.classList.add("wm-panel-module");
    panels.set(id,panel);
    let drag=null;
    head.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;const rect=panel.getBoundingClientRect(),s=stage.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,left:rect.left-s.left,top:rect.top-s.top};head.setPointerCapture(e.pointerId);});
    head.addEventListener("pointermove",e=>{if(!drag)return;const s=stage.getBoundingClientRect();const left=Math.max(0,Math.min(s.width-panel.offsetWidth,drag.left+e.clientX-drag.x));const top=Math.max(0,Math.min(s.height-42,drag.top+e.clientY-drag.y));panel.style.left=(left/s.width*100)+"%";panel.style.top=(top/s.height*100)+"%";});
    const endDrag=()=>{if(drag){drag=null;saveCurrent();}};
    head.addEventListener("pointerup",endDrag);head.addEventListener("pointercancel",endDrag);
    panel.addEventListener("pointerup",()=>{if(!drag)saveCurrent();});
    return panel;
  }
  function renderModulePicker(){
    const select=$("wmModuleSelect"),list=$("wmModuleList");if(!select||!list)return;
    select.replaceChildren();list.replaceChildren();
    MODULES.forEach(([id,label])=>{
      const option=document.createElement("option");option.value=id;option.textContent=label;select.append(option);
      const row=document.createElement("label");row.className="wm-module-option";
      const check=document.createElement("input");check.type="checkbox";check.value=id;check.checked=panels.has(id);check.addEventListener("change",()=>{if(check.checked){makePanel(id);setStageStatus();}else{restoreModule(id);setStageStatus();}saveCurrent();});
      const text=document.createElement("span");text.textContent=label;row.append(check,text);list.append(row);
    });
  }
  function applyLayout(layout,name){
    if(!active)return;
    [...panels.keys()].forEach(restoreModule);
    (layout?.panels||[]).forEach(item=>makePanel(item.id,item));
    saved.current={panels:layout?.panels||[]};saved.currentName=name||layout?.name||"Custom layout";
    if($("wmLayoutName"))$("wmLayoutName").value=saved.currentName;
    renderModulePicker();setStageStatus();status("Layout loaded. Drag panel headers to move; resize from a panel corner.");
  }
  function enter(){
    if(active)return;active=true;stage=$("wmStage");if(!stage)return;
    const layout=saved.current||presets.editing;
    applyLayout(layout,saved.currentName||"Editing Desk");
  }
  function exit(keep=true){if(!active)return;if(keep)saveCurrent();restoreAll();}
  function init(){
    saved=readSaved();stage=$("wmStage");
    const detached=new URL(location.href).searchParams.get("aquarelle-detached");
    if(detached&&MODULES.some(x=>x[0]===detached)){
      document.body.classList.add("wm-detached");
      document.querySelectorAll(".section").forEach(s=>{s.classList.toggle("wm-detached-active",s.id===detached);s.classList.toggle("active",s.id===detached);});
      const banner=document.createElement("div");banner.className="wm-detached-banner";banner.innerHTML="<span> AQUARELLE STUDIO · DETACHED MODULE </span><button class='btn' type='button'>Return to main studio</button>";
      document.querySelector(".content").prepend(banner);banner.querySelector("button").addEventListener("click",()=>window.close());
      document.title="AQUARELLE · "+moduleLabel(detached);
      return;
    }
    renderModulePicker();
    $("wmAddModule")?.addEventListener("click",()=>{const id=$("wmModuleSelect").value;if(!panels.has(id)){makePanel(id);renderModulePicker();setStageStatus();saveCurrent();}});
    $("wmApplyPreset")?.addEventListener("click",()=>{const key=$("wmPreset").value;if(key==="custom"){status("Custom layout selected. Add, move and resize panels, then save.");return;}applyLayout(presets[key],presets[key].name);});
    $("wmSave")?.addEventListener("click",saveCurrent);
    $("wmReset")?.addEventListener("click",()=>{applyLayout(presets.editing,presets.editing.name);$("wmPreset").value="editing";});
    $("wmClear")?.addEventListener("click",()=>{[...panels.keys()].forEach(restoreModule);renderModulePicker();setStageStatus();saveCurrent();status("Workspace cleared. Your project and media files were not changed.");});
    $("wmPopAll")?.addEventListener("click",()=>{if(!panels.size)return status("Add modules to the workspace first.",true);[...panels.keys()].forEach(id=>popout(id));});
    const workspaceNav=document.querySelector('[data-view="workspace"]');
    workspaceNav?.addEventListener("click",()=>enter());
    window.AquarelleWorkspace={enter,exit,isActive:()=>active,save:saveCurrent};
    if(location.hash==="#workspace")enter();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
