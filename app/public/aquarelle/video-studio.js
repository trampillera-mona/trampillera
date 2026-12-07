/* AQUARELLE Video Studio Timeline Editor v2 — local edit metadata only. */
(() => {
  "use strict";
  const DB_NAME="aquarelle-video-edits-v1", STORE="sequences", ACTIVE_KEY="aquarelle-active-project-v1";
  const TRACKS=[["V1","VIDEO 1","video"],["V2","VIDEO 2","video"],["A1","AUDIO 1","audio"],["A2","AUDIO 2","audio"]];
  let db, assets=[], clips=[], cues=[], selectedClipId=null, selectedAssetId=null, previewUrl=null, previewAssetId=null;
  const $=id=>document.getElementById(id);
  const projectId=()=>localStorage.getItem(ACTIVE_KEY)||"unassigned";
  const uid=()=>crypto.randomUUID?crypto.randomUUID():"item-"+Date.now()+"-"+Math.random().toString(36).slice(2);
  const sec=v=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
  const fmt=v=>{const n=Math.max(0,Number(v)||0),m=Math.floor(n/60),s=n-m*60;return m+":"+s.toFixed(1).padStart(4,"0");};
  const trackInfo=id=>TRACKS.find(t=>t[0]===id)||TRACKS[0];
  function openDb(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>r.result.createObjectStore(STORE,{keyPath:"projectId"});r.onsuccess=()=>{db=r.result;resolve(db);};r.onerror=()=>reject(r.error);});}
  function readSequence(id){return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).get(id);r.onsuccess=()=>resolve(r.result||{clips:[],cues:[]});r.onerror=()=>reject(r.error);});}
  function save(){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put({projectId:projectId(),clips,cues,updatedAt:new Date().toISOString(),schemaVersion:2});tx.oncomplete=()=>resolve(true);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error("Save aborted"));});}
  const assetById=id=>assets.find(a=>a.id===id)||null;
  const selectedAsset=()=>assetById(selectedAssetId);
  const selectedClip=()=>clips.find(c=>c.id===selectedClipId)||null;
  function status(msg,error=false){const el=$("videoEditStatus");if(el){el.textContent=msg;el.style.color=error?"#e0a17f":"";}}
  function setPreview(asset,clip=null){
    const wrap=$("videoPreviewWrap");if(!wrap)return;
    if(!asset){wrap.replaceChildren();const empty=document.createElement("div");empty.className="empty";empty.textContent="Import footage or sound, then select a source or timeline clip.";wrap.append(empty);$("videoSourceStatus").textContent="NO SOURCE SELECTED";$("videoDurationLabel").textContent="Duration: —";return;}
    if(previewAssetId!==asset.id){if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(asset.blob);previewAssetId=asset.id;}
    wrap.replaceChildren();
    const media=document.createElement(asset.kind==="audio"?"audio":"video");media.src=previewUrl;media.controls=true;media.preload="metadata";
    if(asset.kind==="video")media.playsInline=true;
    media.addEventListener("loadedmetadata",()=>{$("videoDurationLabel").textContent="Source: "+fmt(media.duration);if(clip&&Number.isFinite(media.duration)){try{media.currentTime=Math.min(clip.inPoint,media.duration);}catch{}}},{once:true});
    wrap.append(media);applyPreviewGrade(clip);$("videoSourceStatus").textContent=(asset.kind==="audio"?"LOCAL AUDIO PREVIEW":"LOCAL VIDEO PREVIEW");
  }
  function renderSources(){
    const select=$("videoSourceSelect"),previous=selectedAssetId;select.replaceChildren();
    const list=assets.filter(a=>(a.kind==="video"||a.kind==="audio")&&a.projectId===projectId());
    list.forEach(a=>{const o=document.createElement("option");o.value=a.id;o.textContent=(a.kind==="audio"?"♫ ":"▶ ")+a.name;select.append(o);});
    if(!list.length){const o=document.createElement("option");o.value="";o.textContent="No video/audio in active project";select.append(o);}
    selectedAssetId=list.some(a=>a.id===previous)?previous:(list[0]?.id||null);select.value=selectedAssetId||"";
    $("videoProjectLabel").textContent="Project: "+(projectId()==="unassigned"?"Unassigned":projectId().slice(0,8));
    $("videoAddClip").disabled=!selectedAsset();
    if(selectedAsset())setPreview(selectedAsset());else setPreview(null);
    syncTrackOptions();
  }
  function applyPreviewGrade(clip){
    const media=$("videoPreviewWrap")?.querySelector("video");if(!media)return;
    const g=clip?.colorGrade||{};
    const exposure=Math.max(-2,Math.min(2,Number(g.exposureEV)||0));
    const contrast=Math.max(50,Math.min(150,Number(g.contrast)||100));
    const saturation=Math.max(0,Math.min(200,Number(g.saturation)||100));
    const hue=Math.max(-180,Math.min(180,Number(g.hueDeg)||0));
    media.style.filter=`brightness(${Math.pow(2,exposure).toFixed(3)}) contrast(${contrast}%) saturate(${saturation}%) hue-rotate(${hue}deg)`;
  }
  function readColorGrade(){const n=(id,fallback)=>{const v=Number($(id).value);return Number.isFinite(v)?v:fallback;};return {exposureEV:Math.max(-2,Math.min(2,n("videoGradeExposure",0))),contrast:Math.max(50,Math.min(150,n("videoGradeContrast",100))),saturation:Math.max(0,Math.min(200,n("videoGradeSaturation",100))),hueDeg:Math.max(-180,Math.min(180,n("videoGradeHue",0)))};}
  function writeColorGrade(g={}){$("videoGradeExposure").value=g.exposureEV??0;$("videoGradeContrast").value=g.contrast??100;$("videoGradeSaturation").value=g.saturation??100;$("videoGradeHue").value=g.hueDeg??0;applyPreviewGrade({colorGrade:readColorGrade()});}
  function syncAppearanceOptions(selectedValue=""){
    const select=$("videoAppearanceSelect");if(!select)return;
    const current=selectedValue||select.value;select.replaceChildren();
    const none=document.createElement("option");none.value="";none.textContent="No character appearance assigned";select.append(none);
    const api=window.AquarelleCharacterDNA;
    (api?.allVariants?.()||[]).forEach(v=>{const o=document.createElement("option");o.value=v.characterId+"::"+v.appearanceVariantId;o.textContent=v.characterName+" · "+v.appearanceVariantLabel+" ["+v.appearanceType+"]";select.append(o);});
    select.value=[...select.options].some(o=>o.value===current)?current:"";
  }
  function selectedAppearance(){
    const value=$("videoAppearanceSelect")?.value||"";if(!value||!window.AquarelleCharacterDNA)return null;
    const [characterId,variantId]=value.split("::");return window.AquarelleCharacterDNA.getVariant(characterId,variantId);
  }
  function syncTrackOptions(){
    const asset=selectedAsset(),select=$("videoTrackSelect"),kind=asset?.kind||"video";
    [...select.options].forEach(o=>{o.disabled=!!asset&&trackInfo(o.value)[2]!==kind;});
    if(asset&&trackInfo(select.value)[2]!==kind)select.value=kind==="audio"?"A1":"V1";
  }
  function laneClips(track){return clips.filter(c=>(c.track||"V1")===track).sort((a,b)=>(a.timelineStart||0)-(b.timelineStart||0));}
  function durationOf(c){return Math.max(0,sec(c.outPoint)-sec(c.inPoint));}
  function timelineEnd(c){return sec(c.timelineStart)+durationOf(c);}
  function laneEnd(track){return laneClips(track).reduce((max,c)=>Math.max(max,timelineEnd(c)),0);}
  function renderTimeline(){
    const target=$("videoTimeline");target.replaceChildren();
    TRACKS.forEach(([id,label,kind])=>{
      const lane=laneClips(id),section=document.createElement("section");section.className="video-track";
      const head=document.createElement("div");head.className="video-track-head";
      const title=document.createElement("span");title.textContent=label;
      const count=document.createElement("span");count.textContent=lane.length+" CLIP(S)";
      head.append(title,count);const body=document.createElement("div");body.className="video-track-lane";
      if(!lane.length){const empty=document.createElement("span");empty.className="video-note";empty.textContent="Add "+kind+" clips to this track";body.append(empty);}
      lane.forEach(c=>{
        const asset=assetById(c.assetId),card=document.createElement("article");
        card.className="video-track-clip "+(kind==="audio"?"audio ":"")+(c.id===selectedClipId?"selected":"");
        const name=document.createElement("strong");name.textContent=c.label||asset?.name||"Missing media";
        const meta=document.createElement("small");meta.textContent=fmt(c.timelineStart||0)+" · source "+fmt(c.inPoint)+"–"+fmt(c.outPoint)+" · "+fmt(durationOf(c));
        const actions=document.createElement("div");actions.className="video-track-clip-actions";
        const btn=(label,fn)=>{const b=document.createElement("button");b.className="btn";b.textContent=label;b.addEventListener("click",e=>{e.stopPropagation();fn();});return b;};
        actions.append(btn("Select",()=>selectClip(c.id)),btn("←",()=>shiftClip(c.id,-1)),btn("→",()=>shiftClip(c.id,1)),btn("Remove",()=>removeClip(c.id)));
        card.append(name,meta,actions);card.addEventListener("click",()=>selectClip(c.id));body.append(card);
      });
      section.append(head,body);target.append(section);
    });
    const maxEnd=clips.reduce((m,c)=>Math.max(m,timelineEnd(c)),0);
    $("videoTimelineCount").textContent="Timeline: "+clips.length+" clip(s)";
    $("videoSequenceDuration").textContent="Estimated sequence: "+fmt(maxEnd);
  }
  function renderCues(){
    const target=$("videoCueList");target.replaceChildren();
    if(!cues.length){const e=document.createElement("div");e.className="empty";e.textContent="No subtitle or title cues yet.";target.append(e);return;}
    cues.sort((a,b)=>a.start-b.start).forEach(c=>{
      const row=document.createElement("div");row.className="video-cue";const text=document.createElement("div");
      const strong=document.createElement("strong");strong.textContent=c.text;const small=document.createElement("small");small.textContent=fmt(c.start)+" → "+fmt(c.end);text.append(strong,small);
      const del=document.createElement("button");del.className="btn";del.textContent="Remove";del.addEventListener("click",async()=>{cues=cues.filter(x=>x.id!==c.id);renderCues();await persist();});
      row.append(text,del);target.append(row);
    });
  }
  async function persist(){try{await save();$("videoSaveState").textContent="SAVED LOCALLY · "+new Date().toLocaleTimeString();return true;}catch(e){$("videoSaveState").textContent="SAVE ERROR · "+(e.message||"storage unavailable");return false;}}
  function selectClip(id){
    const c=clips.find(x=>x.id===id);if(!c)return;selectedClipId=id;selectedAssetId=c.assetId;
    $("videoSourceSelect").value=c.assetId;$("videoTrackSelect").value=c.track||"V1";
    syncAppearanceOptions(c.characterId&&c.appearanceVariantId?c.characterId+"::"+c.appearanceVariantId:"");
    $("videoInPoint").value=c.inPoint;$("videoOutPoint").value=c.outPoint;$("videoClipLabel").value=c.label||"";
    $("videoClipGain").value=c.gainPercent??100;$("videoFadeIn").value=c.fadeInSeconds??0;$("videoFadeOut").value=c.fadeOutSeconds??0;writeColorGrade(c.colorGrade||{});
    $("videoUpdateClip").disabled=false;$("videoSplitClip").disabled=durationOf(c)<=0;
    setPreview(assetById(c.assetId),c);renderSources();renderTimeline();$("videoTrackSelect").value=c.track||"V1";
  }
  function shiftClip(id,delta){
    const c=clips.find(x=>x.id===id);if(!c)return;const lane=laneClips(c.track||"V1"),i=lane.findIndex(x=>x.id===id),other=lane[i+delta];
    if(!other)return;const pos=c.timelineStart||0;c.timelineStart=other.timelineStart||0;other.timelineStart=pos;renderTimeline();persist();
  }
  function removeClip(id){clips=clips.filter(c=>c.id!==id);if(selectedClipId===id){selectedClipId=null;$("videoUpdateClip").disabled=true;$("videoSplitClip").disabled=true;setPreview(selectedAsset());}renderTimeline();persist();}
  function mediaDuration(asset){
    return new Promise(resolve=>{const el=document.createElement(asset.kind==="audio"?"audio":"video"),url=URL.createObjectURL(asset.blob);el.preload="metadata";el.onloadedmetadata=()=>{const d=el.duration;URL.revokeObjectURL(url);resolve(d);};el.onerror=()=>{URL.revokeObjectURL(url);resolve(0);};el.src=url;});
  }
  async function addClip(){
    const asset=selectedAsset();if(!asset)return status("Import a video or audio file into the active project first.",true);
    const duration=await mediaDuration(asset);if(!Number.isFinite(duration)||duration<=0)return status("The browser could not read the source duration.",true);
    const start=sec($("videoInPoint").value),raw=$("videoOutPoint").value.trim(),end=raw===""?duration:sec(raw),track=$("videoTrackSelect").value;
    if(trackInfo(track)[2]!==asset.kind)return status("Video sources belong on V1/V2; audio sources belong on A1/A2.",true);
    if(start>=end||end>duration+0.05)return status("Check the In/Out points; they must fit inside the source duration.",true);
    const gain=Math.max(0,Math.min(200,Number($("videoClipGain").value)||0)),fadeIn=sec($("videoFadeIn").value),fadeOut=sec($("videoFadeOut").value);
    if(asset.kind==="audio"&&(fadeIn+fadeOut>=(end-start)))return status("Audio fades must fit inside the selected clip duration.",true);
    const appearance=selectedAppearance();
    const c={id:uid(),assetId:asset.id,label:$("videoClipLabel").value.trim()||asset.name,inPoint:start,outPoint:Math.min(end,duration),track,timelineStart:laneEnd(track),gainPercent:asset.kind==="audio"?gain:100,fadeInSeconds:asset.kind==="audio"?fadeIn:0,fadeOutSeconds:asset.kind==="audio"?fadeOut:0,colorGrade:asset.kind==="video"?readColorGrade():null,...(appearance?{characterId:appearance.characterId,characterName:appearance.characterName,identityAnchors:appearance.identityAnchors,appearanceVariantId:appearance.appearanceVariantId,appearanceVariantLabel:appearance.appearanceVariantLabel,appearanceType:appearance.appearanceType,appearanceDescription:appearance.appearanceDescription,wardrobe:appearance.wardrobe,faceHairMakeup:appearance.faceHairMakeup,continuityNotes:appearance.continuityNotes}:{})};
    clips.push(c);selectedClipId=c.id;selectClip(c.id);renderTimeline();
    const ok=await persist();status(ok?"Clip added to "+trackInfo(track)[1]+". Original media remains unchanged.":"Clip added in memory, but local save failed.",!ok);
  }
  async function updateClip(){
    const c=selectedClip(),asset=selectedAsset();if(!c||!asset)return;
    const duration=await mediaDuration(asset),start=sec($("videoInPoint").value),end=sec($("videoOutPoint").value),track=$("videoTrackSelect").value;
    if(trackInfo(track)[2]!==asset.kind)return status("The selected media type does not match this track.",true);
    if(!(end>start)||end>duration)return status("The In/Out points are invalid for this source.",true);
    c.assetId=asset.id;c.inPoint=start;c.outPoint=end;c.label=$("videoClipLabel").value.trim()||asset.name;c.track=track;
    const gain=Math.max(0,Math.min(200,Number($("videoClipGain").value)||0)),fadeIn=sec($("videoFadeIn").value),fadeOut=sec($("videoFadeOut").value);
    if(asset.kind==="audio"&&(fadeIn+fadeOut>=end-start))return status("Audio fades must fit inside the selected clip duration.",true);
    c.gainPercent=asset.kind==="audio"?gain:100;c.fadeInSeconds=asset.kind==="audio"?fadeIn:0;c.fadeOutSeconds=asset.kind==="audio"?fadeOut:0;c.colorGrade=asset.kind==="video"?readColorGrade():null;
    const appearance=selectedAppearance();
    ["characterId","characterName","identityAnchors","appearanceVariantId","appearanceVariantLabel","appearanceType","appearanceDescription","wardrobe","faceHairMakeup","continuityNotes"].forEach(k=>delete c[k]);
    if(appearance)Object.assign(c,{characterId:appearance.characterId,characterName:appearance.characterName,identityAnchors:appearance.identityAnchors,appearanceVariantId:appearance.appearanceVariantId,appearanceVariantLabel:appearance.appearanceVariantLabel,appearanceType:appearance.appearanceType,appearanceDescription:appearance.appearanceDescription,wardrobe:appearance.wardrobe,faceHairMakeup:appearance.faceHairMakeup,continuityNotes:appearance.continuityNotes});
    c.timelineStart=Math.min(sec(c.timelineStart),Math.max(0,laneEnd(track)-durationOf(c)));
    renderTimeline();const ok=await persist();status(ok?"Clip changes saved.":"Could not save clip changes.",!ok);
  }
  async function splitSelected(){
    const c=selectedClip();if(!c)return;
    const raw=$("videoSplitAt").value.trim(),at=raw===""?(c.inPoint+c.outPoint)/2:sec(raw);
    if(!(at>c.inPoint&&at<c.outPoint))return status("Split point must be inside the selected clip's source In/Out range.",true);
    const right={...c,id:uid(),inPoint:at,timelineStart:sec(c.timelineStart)+(at-c.inPoint),label:(c.label||"Clip")+" · B"};
    c.outPoint=at;c.label=(c.label||"Clip")+" · A";clips.push(right);renderTimeline();const ok=await persist();
    status(ok?"Clip split into two adjacent edit segments.":"Split created, but save failed.",!ok);
  }
  async function addCue(){
    const start=sec($("videoCueStart").value),end=sec($("videoCueEnd").value),text=$("videoCueText").value.trim();
    if(!text)return status("Enter subtitle or title text first.",true);
    if(!(end>start))return status("Cue end must be later than cue start.",true);
    cues.push({id:uid(),start,end,text});$("videoCueText").value="";renderCues();const ok=await persist();status(ok?"Subtitle/title cue saved to this project.":"Cue added, but local save failed.",!ok);
  }
  function exportEdl(){
    const payload={format:"AQUARELLE_VIDEO_EDIT_DECISION_LIST",version:4,projectId:projectId(),exportedAt:new Date().toISOString(),renderedVideo:false,tracks:TRACKS.map(([id,label,kind])=>({id,label,kind,clips:laneClips(id).map(c=>({sourceAssetId:c.assetId,sourceName:assetById(c.assetId)?.name||null,label:c.label,sourceInSeconds:c.inPoint,sourceOutSeconds:c.outPoint,timelineStartSeconds:c.timelineStart||0,durationSeconds:durationOf(c),audioMix:{gainPercent:c.gainPercent??100,fadeInSeconds:c.fadeInSeconds??0,fadeOutSeconds:c.fadeOutSeconds??0},colorGrade:c.colorGrade||{exposureEV:0,contrast:100,saturation:100,hueDeg:0},character:c.characterId?{id:c.characterId,name:c.characterName,identityAnchors:c.identityAnchors,appearanceVariantId:c.appearanceVariantId,appearanceVariant:c.appearanceVariantLabel,appearanceType:c.appearanceType,appearanceDescription:c.appearanceDescription,wardrobe:c.wardrobe,faceHairMakeup:c.faceHairMakeup,continuityNotes:c.continuityNotes}:null}))})),subtitleCues:cues.map(c=>({startSeconds:c.start,endSeconds:c.end,text:c.text}))};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="aquarelle-video-edit-list-v4.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status("Version 4 edit decision list exported. Color and audio settings are instructions; this is not a rendered video.");
  }
  async function refresh(){
    await window.AquarelleMediaVault.ready();assets=await window.AquarelleMediaVault.list();
    const data=await readSequence(projectId());clips=(data.clips||[]).map(c=>({...c,track:c.track||"V1",timelineStart:Number.isFinite(c.timelineStart)?c.timelineStart:0}));cues=data.cues||[];
    let cursor=0;clips.filter(c=>c.track==="V1").sort((a,b)=>(a.timelineStart||0)-(b.timelineStart||0)).forEach(c=>{if(!c.timelineStart&&cursor>0)c.timelineStart=cursor;cursor=Math.max(cursor,timelineEnd(c));});
    selectedClipId=null;syncAppearanceOptions();renderSources();renderTimeline();renderCues();$("videoUpdateClip").disabled=true;$("videoSplitClip").disabled=true;
  }
  async function init(){
    try{
      await openDb();await window.AquarelleMediaVault.ready();await refresh();
      syncAppearanceOptions();
      $("videoSourceSelect").addEventListener("change",()=>{selectedAssetId=$("videoSourceSelect").value||null;setPreview(selectedAsset());syncTrackOptions();$("videoUpdateClip").disabled=true;$("videoSplitClip").disabled=true;});
      $("videoAppearanceSelect")?.addEventListener("change",()=>{});
      ["videoGradeExposure","videoGradeContrast","videoGradeSaturation","videoGradeHue"].forEach(id=>$(id)?.addEventListener("input",()=>applyPreviewGrade({colorGrade:readColorGrade()})));
      $("videoAddClip").addEventListener("click",addClip);$("videoUpdateClip").addEventListener("click",updateClip);$("videoSplitClip").addEventListener("click",splitSelected);
      $("videoAddCue").addEventListener("click",addCue);$("videoExportEdl").addEventListener("click",exportEdl);
      $("videoClearTimeline").addEventListener("click",async()=>{if(!clips.length&&!cues.length)return;if(!confirm("Clear all timeline clips and title/subtitle cues? Original media files will not be removed."))return;clips=[];cues=[];selectedClipId=null;renderTimeline();renderCues();setPreview(selectedAsset());$("videoUpdateClip").disabled=true;$("videoSplitClip").disabled=true;await persist();});
      document.querySelectorAll('[data-view="video"]').forEach(b=>b.addEventListener("click",refresh));
      window.addEventListener("aquarelle-project-changed",refresh);window.addEventListener("aquarelle-media-updated",refresh);
      window.addEventListener("aquarelle-character-dna-updated",()=>syncAppearanceOptions());
      window.addEventListener("pagehide",()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);});
    }catch(e){status("Video editing desk unavailable: "+(e.message||"local storage error"),true);}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();