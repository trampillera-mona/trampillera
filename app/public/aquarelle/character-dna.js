/* AQUARELLE Character & Appearance DNA — project-local creative continuity profiles. */
(() => {
  "use strict";
  const KEY="aquarelle-character-dna-v1", PROJECT_KEY="aquarelle-active-project-v1";
  const $=id=>document.getElementById(id);
  const projectId=()=>localStorage.getItem(PROJECT_KEY)||"unassigned";
  const uid=()=>crypto.randomUUID?crypto.randomUUID():"dna-"+Date.now()+"-"+Math.random().toString(36).slice(2);
  let profiles=[], selectedProfileId=null;
  const safe=(v,n=2000)=>typeof v==="string"?v.slice(0,n):"";
  function readAll(){try{const raw=JSON.parse(localStorage.getItem(KEY)||"{}");return raw&&typeof raw==="object"?raw:{}}catch{return {}}}
  function load(){const all=readAll(),data=all[projectId()]||[];profiles=Array.isArray(data)?data.filter(p=>p&&typeof p.id==="string").map(p=>({...p,name:safe(p.name,120),identity:safe(p.identity,3000),variants:Array.isArray(p.variants)?p.variants.map(v=>({...v,label:safe(v.label,120),type:safe(v.type,40),appearance:safe(v.appearance,3000),wardrobe:safe(v.wardrobe,2000),face:safe(v.face,2000),notes:safe(v.notes,2000)})):[]})):[];selectedProfileId=profiles[0]?.id||null;}
  function save(){const all=readAll();all[projectId()]=profiles;localStorage.setItem(KEY,JSON.stringify(all));$("dnaSaveStatus").textContent="SAVED LOCALLY · "+new Date().toLocaleTimeString();refreshSelectors();window.dispatchEvent(new Event("aquarelle-character-dna-updated"));return true;}
  const selected=()=>profiles.find(p=>p.id===selectedProfileId)||null;
  function refreshSelectors(){
    const psel=$("dnaProfileSelect"),vsel=$("dnaVariantSelect");if(!psel||!vsel)return;
    const oldP=psel.value,oldV=vsel.value;psel.replaceChildren();
    profiles.forEach(p=>{const o=document.createElement("option");o.value=p.id;o.textContent=p.name;psel.append(o)});
    if(!profiles.length){const o=document.createElement("option");o.value="";o.textContent="No character profiles";psel.append(o);}
    selectedProfileId=profiles.some(p=>p.id===oldP)?oldP:(selectedProfileId&&profiles.some(p=>p.id===selectedProfileId)?selectedProfileId:(profiles[0]?.id||null));
    psel.value=selectedProfileId||"";
    const profile=selected();vsel.replaceChildren();
    (profile?.variants||[]).forEach(v=>{const o=document.createElement("option");o.value=v.id;o.textContent=v.label+" · "+v.type;vsel.append(o)});
    if(!profile?.variants?.length){const o=document.createElement("option");o.value="";o.textContent="No appearance variants";vsel.append(o);}
    if([...vsel.options].some(o=>o.value===oldV))vsel.value=oldV;
  }
  function render(){
    const list=$("dnaVariantList");if(!list)return;list.replaceChildren();
    if(!profiles.length){const e=document.createElement("div");e.className="empty";e.textContent="Create a character profile, then add as many scene-specific appearance variants as the story requires.";list.append(e);refreshSelectors();return;}
    profiles.forEach(p=>{
      const card=document.createElement("article");card.className="video-cue";const info=document.createElement("div");
      const title=document.createElement("strong");title.textContent=p.name;
      const anchors=document.createElement("small");anchors.textContent="Identity anchors: "+(p.identity||"Not defined");
      info.append(title,anchors);
      (p.variants||[]).forEach(v=>{const row=document.createElement("small");row.textContent="• "+v.label+" ["+v.type+"] — "+[v.appearance,v.wardrobe].filter(Boolean).join(" · ");row.style.display="block";row.style.marginTop="5px";info.append(row)});
      const actions=document.createElement("div");actions.style.display="grid";actions.style.gap="5px";
      const choose=document.createElement("button");choose.className="btn";choose.textContent=p.id===selectedProfileId?"Selected":"Select";choose.addEventListener("click",()=>{selectedProfileId=p.id;render();});
      const del=document.createElement("button");del.className="btn";del.textContent="Remove";del.addEventListener("click",()=>{if(!confirm("Remove this character profile and its appearance variants from this project? Existing clip notes remain in the edit list."))return;profiles=profiles.filter(x=>x.id!==p.id);selectedProfileId=profiles[0]?.id||null;save();render();});
      actions.append(choose,del);card.append(info,actions);list.append(card);
    });refreshSelectors();
  }
  function createProfile(){
    const name=$("dnaCharacterName").value.trim(),identity=$("dnaIdentityAnchors").value.trim();
    if(!name){$("dnaSaveStatus").textContent="Enter a character name first.";return;}
    const p={id:uid(),name,identity,variants:[]};profiles.push(p);selectedProfileId=p.id;
    $("dnaCharacterName").value="";$("dnaIdentityAnchors").value="";save();render();
  }
  function addVariant(){
    const p=selected();if(!p){$("dnaSaveStatus").textContent="Create or select a character first.";return;}
    const label=$("dnaVariantLabel").value.trim()||$("dnaVariantType").value;
    const v={id:uid(),label,type:$("dnaVariantType").value,appearance:$("dnaAppearance").value.trim(),wardrobe:$("dnaWardrobe").value.trim(),face:$("dnaFaceHair").value.trim(),notes:$("dnaVariantNotes").value.trim()};
    if(!v.appearance&&!v.wardrobe&&!v.face){$("dnaSaveStatus").textContent="Describe at least one appearance change.";return;}
    p.variants.push(v);$("dnaVariantLabel").value="";$("dnaAppearance").value="";$("dnaWardrobe").value="";$("dnaFaceHair").value="";$("dnaVariantNotes").value="";save();render();
  }
  function getVariant(profileId,variantId){const p=profiles.find(x=>x.id===profileId);const v=p?.variants.find(x=>x.id===variantId);return p&&v?{characterId:p.id,characterName:p.name,identityAnchors:p.identity,appearanceVariantId:v.id,appearanceVariantLabel:v.label,appearanceType:v.type,appearanceDescription:v.appearance,wardrobe:v.wardrobe,faceHairMakeup:v.face,continuityNotes:v.notes}:null;}
  function findVariant(clip){return clip?.appearanceVariantId?getVariant(clip.characterId,clip.appearanceVariantId):null;}
  function allVariants(){return profiles.flatMap(p=>(p.variants||[]).map(v=>getVariant(p.id,v.id))).filter(Boolean);}
  function setFromClip(clip){if(!clip?.characterId)return;selectedProfileId=clip.characterId;refreshSelectors();if($("dnaVariantSelect"))$("dnaVariantSelect").value=clip.appearanceVariantId||"";}
  function currentSelection(){return getVariant($("dnaProfileSelect")?.value,$("dnaVariantSelect")?.value);}
  function init(){
    if(!$("dnaProfileSelect"))return;load();render();
    $("dnaProfileSelect").addEventListener("change",e=>{selectedProfileId=e.target.value;refreshSelectors();});
    $("dnaCreateCharacter").addEventListener("click",createProfile);$("dnaAddVariant").addEventListener("click",addVariant);
    window.addEventListener("aquarelle-project-changed",()=>{load();render();});
  }
  window.AquarelleCharacterDNA={currentSelection,findVariant,getVariant,allVariants,setFromClip,refreshSelectors,projectChanged:()=>{load();render();}};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();