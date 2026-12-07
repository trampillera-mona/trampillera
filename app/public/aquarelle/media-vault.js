/* AQUARELLE local media vault — IndexedDB browser storage, no cloud upload. */
(() => {
  "use strict";
  const DB_NAME = "aquarelle-media-v1";
  const STORE = "assets";
  const ACTIVE_KEY = "aquarelle-active-project-v1";
  const MAX_FILE_BYTES = 200 * 1024 * 1024;
  let db;
  const objectUrls = new Map();
  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const activeProjectId = () => localStorage.getItem(ACTIVE_KEY) || "unassigned";
  const formatBytes = (n) => n < 1024*1024 ? (n/1024).toFixed(0)+" KB" : (n/1024/1024).toFixed(1)+" MB";
  function openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore(STORE, {keyPath:"id"});
        store.createIndex("projectId", "projectId", {unique:false});
        store.createIndex("createdAt", "createdAt", {unique:false});
      };
      request.onsuccess = () => { db = request.result; resolve(db); };
      request.onerror = () => reject(request.error);
    });
  }
  function transaction(mode="readonly") { return db.transaction(STORE, mode).objectStore(STORE); }
  function allAssets() {
    return new Promise((resolve,reject) => {
      const req=transaction().getAll();
      req.onsuccess=()=>resolve(req.result.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)));
      req.onerror=()=>reject(req.error);
    });
  }
  function saveAsset(asset) {
    return new Promise((resolve,reject) => {
      const req=transaction("readwrite").put(asset);
      req.onsuccess=()=>resolve();
      req.onerror=()=>reject(req.error);
    });
  }
  function deleteAsset(id) {
    return new Promise((resolve,reject) => {
      const req=transaction("readwrite").delete(id);
      req.onsuccess=()=>resolve();
      req.onerror=()=>reject(req.error);
    });
  }
  function previewUrl(asset) {
    if(!objectUrls.has(asset.id)) objectUrls.set(asset.id, URL.createObjectURL(asset.blob));
    return objectUrls.get(asset.id);
  }
  function releaseUrls() {
    for(const url of objectUrls.values()) URL.revokeObjectURL(url);
    objectUrls.clear();
  }
  function mediaCard(asset) {
    const url=previewUrl(asset);
    const visual=asset.kind==="image"
      ? '<img src="'+url+'" alt="'+escapeHtml(asset.name)+'" loading="lazy">'
      : asset.kind==="video"
        ? '<video src="'+url+'" controls preload="metadata"></video>'
        : '<div class="media-audio">♫ AUDIO</div>';
    return '<article class="media-card"><div class="media-preview">'+visual+'</div><div class="media-meta"><b>'+escapeHtml(asset.name)+'</b><small>'+asset.kind.toUpperCase()+' · '+formatBytes(asset.size)+' · '+escapeHtml(asset.projectId==="unassigned"?"No project":asset.projectTitle||"Project")+'</small><button class="btn media-delete" data-delete="'+asset.id+'">Remove</button></div></article>';
  }
  async function render() {
    if(!db) return;
    try {
      const assets=await allAssets();
      const projectId=activeProjectId();
      const current=assets.filter(a=>a.projectId===projectId);
      const imageGrid=$("imageMediaGrid"), videoGrid=$("videoMediaGrid"), library=$("assetGrid");
      if(imageGrid) { const list=current.filter(a=>a.kind==="image"); imageGrid.innerHTML=list.length?list.map(mediaCard).join(""):'<div class="empty">No images in this project yet. Import image files to begin.</div>'; }
      if(videoGrid) { const list=current.filter(a=>a.kind==="video"); videoGrid.innerHTML=list.length?list.map(mediaCard).join(""):'<div class="empty">No videos in this project yet. Import video files to preview them here.</div>'; }
      if(library) library.innerHTML=assets.length?assets.map(mediaCard).join(""):'<div class="empty">Your local media library is empty.</div>';
      const count=$("mediaCount"); if(count) count.textContent=assets.length+" FILES";
      const statusText=assets.length+" local file(s) · "+current.length+" in active project · browser storage only";
      ["mediaStatusImage","mediaStatusVideo","mediaStatusLibrary"].forEach(id=>{const el=$(id);if(el)el.textContent=statusText;});
      window.dispatchEvent(new Event("aquarelle-media-updated"));
      document.querySelectorAll("[data-delete]").forEach(btn=>btn.addEventListener("click",async()=>{
        await deleteAsset(btn.dataset.delete);
        const url=objectUrls.get(btn.dataset.delete); if(url) URL.revokeObjectURL(url);
        objectUrls.delete(btn.dataset.delete); await render();
      }));
    } catch(error) {
      ["mediaStatusImage","mediaStatusVideo","mediaStatusLibrary"].forEach(id=>{const el=$(id);if(el)el.textContent="Could not read local media storage: "+(error.message||"unknown error");});
    }
  }
  const readyPromise = new Promise(resolve => window.addEventListener("aquarelle-media-ready", resolve, { once: true }));
  window.AquarelleMediaVault = {
    ready: () => db ? Promise.resolve() : readyPromise,
    list: allAssets,
    get: (id) => new Promise((resolve,reject) => {
      const req = transaction().get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    }),
    activeProjectId,
    async importBlob(blob, name) {
      if (!(blob instanceof Blob) || !blob.size) throw new Error("Generated media is empty or invalid.");
      if (blob.size > MAX_FILE_BYTES) throw new Error("Generated media exceeds the 200 MB per-file limit.");
      const kind = String(blob.type || "").split("/")[0];
      if (!["image", "video", "audio"].includes(kind)) throw new Error("Generated media type is not supported.");
      let projectTitle = "Unassigned";
      try {
        const projects = JSON.parse(localStorage.getItem("aquarelle-projects-v1") || "[]");
        projectTitle = projects.find(p => p.id === activeProjectId())?.title || "Unassigned";
      } catch {}
      const id = crypto.randomUUID ? crypto.randomUUID() : "media-" + Date.now() + "-" + Math.random().toString(36).slice(2);
      await saveAsset({ id, name: String(name || "generated-media").slice(0, 180), type: blob.type, kind, size: blob.size, createdAt: new Date().toISOString(), projectId: activeProjectId(), projectTitle, blob });
      await render();
      return id;
    }
  };
  async function importFiles(input) {
    const status=$("mediaStatus");
    const files=[...(input.files||[])];
    if(!files.length) return;
    for(const file of files) {
      if(!/^(image|video|audio)\//.test(file.type)) { if(status) status.textContent="Skipped unsupported file: "+file.name; continue; }
      if(file.size>MAX_FILE_BYTES) { if(status) status.textContent="File exceeds the 200 MB per-file browser limit: "+file.name; continue; }
      try {
        let projectTitle="Unassigned";
        try {
          const projects=JSON.parse(localStorage.getItem("aquarelle-projects-v1")||"[]");
          projectTitle=projects.find(p=>p.id===activeProjectId())?.title||"Unassigned";
        } catch {}
        await saveAsset({id:crypto.randomUUID?crypto.randomUUID():"media-"+Date.now()+"-"+Math.random(),name:file.name,type:file.type,kind:file.type.split("/")[0],size:file.size,createdAt:new Date().toISOString(),projectId:activeProjectId(),projectTitle,blob:file});
      } catch(error) {
        if(status) status.textContent="Storage failed for "+file.name+": "+(error.message||"quota or browser restriction");
      }
    }
    input.value="";
    await render();
  }
  function bind(id) {
    const input=$(id);
    if(input) input.addEventListener("change",()=>importFiles(input));
  }
  async function init() {
    try {
      if(!("indexedDB" in window)) throw new Error("IndexedDB is not supported in this browser");
      await openDb();
      bind("imageImport"); bind("videoImport"); bind("libraryImport");
      document.querySelectorAll('[data-view="assets"],[data-view="image"],[data-view="video"]').forEach(el=>el.addEventListener("click",render));
      window.addEventListener("storage",render);
      await render();
      window.dispatchEvent(new Event("aquarelle-media-ready"));
      if($("mediaRefresh")) $("mediaRefresh").addEventListener("click",render);
      if($("mediaRefreshLibrary")) $("mediaRefreshLibrary").addEventListener("click",render);
      window.addEventListener("pagehide",releaseUrls);
    } catch(error) {
      const status=$("mediaStatus");
      if(status) status.textContent="Local media vault unavailable: "+(error.message||"browser storage unavailable");
      window.dispatchEvent(new Event("aquarelle-media-ready"));
    }
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init,{once:true}); else init();
})();
