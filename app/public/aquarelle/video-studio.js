/* AQUARELLE Video Studio — browser-local, non-destructive edit decision list. */
(() => {
  "use strict";
  const DB_NAME = "aquarelle-video-edits-v1";
  const STORE = "sequences";
  const ACTIVE_KEY = "aquarelle-active-project-v1";
  let db;
  let assets = [];
  let clips = [];
  let selectedClipId = null;
  let selectedAssetId = null;
  let previewUrl = null;
  let previewAssetId = null;
  const $ = id => document.getElementById(id);
  const projectId = () => localStorage.getItem(ACTIVE_KEY) || "unassigned";
  const makeId = () => crypto.randomUUID ? crypto.randomUUID() : "clip-" + Date.now() + "-" + Math.random().toString(36).slice(2);
  const seconds = value => Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : 0;
  const fmt = value => {
    const n = Math.max(0, Number(value) || 0);
    const m = Math.floor(n / 60), s = n - m * 60;
    return m + ":" + s.toFixed(1).padStart(4, "0");
  };
  function openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "projectId" });
      request.onsuccess = () => { db = request.result; resolve(db); };
      request.onerror = () => reject(request.error);
    });
  }
  function readSequence(id) {
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).get(id);
      request.onsuccess = () => resolve(request.result?.clips || []);
      request.onerror = () => reject(request.error);
    });
  }
  function saveSequence() {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put({ projectId: projectId(), clips, updatedAt: new Date().toISOString() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error("Save aborted"));
    });
  }
  function selectedAsset() { return assets.find(asset => asset.id === selectedAssetId) || null; }
  function selectedClip() { return clips.find(clip => clip.id === selectedClipId) || null; }
  function setStatus(message, error = false) {
    const el = $("videoEditStatus");
    if (el) { el.textContent = message; el.style.color = error ? "#e0a17f" : ""; }
  }
  function setPreview(asset) {
    const wrap = $("videoPreviewWrap");
    if (!wrap) return;
    if (!asset) {
      wrap.replaceChildren();
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "Import footage, then select a timeline clip to preview it here.";
      wrap.append(empty);
      $("videoSourceStatus").textContent = "NO CLIP SELECTED";
      $("videoDurationLabel").textContent = "Duration: —";
      return;
    }
    if (previewAssetId !== asset.id) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      previewUrl = URL.createObjectURL(asset.blob);
      previewAssetId = asset.id;
    }
    wrap.replaceChildren();
    const video = document.createElement("video");
    video.src = previewUrl;
    video.controls = true;
    video.preload = "metadata";
    video.playsInline = true;
    const clip = selectedClip();
    video.addEventListener("loadedmetadata", () => {
      $("videoDurationLabel").textContent = "Source: " + fmt(video.duration);
      if (clip) {
        const start = Math.min(clip.inPoint, video.duration || clip.inPoint);
        try { video.currentTime = start; } catch {}
      }
    }, { once: true });
    wrap.append(video);
    $("videoSourceStatus").textContent = "LOCAL SOURCE PREVIEW";
  }
  function renderSources() {
    const select = $("videoSourceSelect");
    const previous = selectedAssetId;
    select.replaceChildren();
    const projectAssets = assets.filter(asset => asset.kind === "video" && asset.projectId === projectId());
    projectAssets.forEach(asset => {
      const option = document.createElement("option");
      option.value = asset.id;
      option.textContent = asset.name;
      select.append(option);
    });
    if (!projectAssets.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No video files in active project";
      select.append(option);
    }
    selectedAssetId = projectAssets.some(asset => asset.id === previous) ? previous : (projectAssets[0]?.id || null);
    select.value = selectedAssetId || "";
    $("videoProjectLabel").textContent = "Project: " + (projectId() === "unassigned" ? "Unassigned" : projectId().slice(0, 8));
    const canEdit = !!selectedAsset();
    $("videoAddClip").disabled = !canEdit;
    if (canEdit) setPreview(selectedAsset());
    else setPreview(null);
  }
  function renderTimeline() {
    const target = $("videoTimeline");
    target.replaceChildren();
    if (!clips.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "No clips on the timeline. Select a source and add your first clip.";
      target.append(empty);
    }
    clips.forEach((clip, index) => {
      const asset = assets.find(item => item.id === clip.assetId);
      const row = document.createElement("div");
      row.className = "video-clip" + (clip.id === selectedClipId ? " selected" : "");
      const info = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = (index + 1) + ". " + (clip.label || asset?.name || "Missing source");
      const meta = document.createElement("small");
      meta.textContent = (asset?.name || "Source unavailable") + " · " + fmt(clip.inPoint) + " → " + fmt(clip.outPoint) + " · " + fmt(Math.max(0, clip.outPoint - clip.inPoint));
      info.append(title, meta);
      const actions = document.createElement("div");
      actions.className = "video-clip-actions";
      const makeButton = (label, action, disabled = false) => {
        const button = document.createElement("button");
        button.className = "btn";
        button.textContent = label;
        button.disabled = disabled;
        button.addEventListener("click", event => { event.stopPropagation(); action(); });
        return button;
      };
      actions.append(
        makeButton("Select", () => selectClip(clip.id)),
        makeButton("↑", () => moveClip(index, -1), index === 0),
        makeButton("↓", () => moveClip(index, 1), index === clips.length - 1),
        makeButton("Remove", () => removeClip(clip.id))
      );
      row.append(info, actions);
      row.addEventListener("click", () => selectClip(clip.id));
      target.append(row);
    });
    const total = clips.reduce((sum, clip) => sum + Math.max(0, clip.outPoint - clip.inPoint), 0);
    $("videoTimelineCount").textContent = "Timeline: " + clips.length + " clip(s)";
    $("videoSequenceDuration").textContent = "Estimated sequence: " + fmt(total);
  }
  async function persist() {
    try {
      await saveSequence();
      $("videoSaveState").textContent = "SAVED LOCALLY · " + new Date().toLocaleTimeString();
      return true;
    } catch (error) {
      $("videoSaveState").textContent = "SAVE ERROR · " + (error.message || "storage unavailable");
      return false;
    }
  }
  function selectClip(id) {
    const clip = clips.find(item => item.id === id);
    if (!clip) return;
    selectedClipId = id;
    const asset = assets.find(item => item.id === clip.assetId);
    selectedAssetId = clip.assetId;
    $("videoSourceSelect").value = selectedAssetId;
    $("videoInPoint").value = clip.inPoint;
    $("videoOutPoint").value = clip.outPoint;
    $("videoClipLabel").value = clip.label || "";
    $("videoUpdateClip").disabled = false;
    setPreview(asset);
    renderTimeline();
  }
  function moveClip(index, delta) {
    const next = index + delta;
    if (next < 0 || next >= clips.length) return;
    [clips[index], clips[next]] = [clips[next], clips[index]];
    renderTimeline();
    persist();
  }
  function removeClip(id) {
    clips = clips.filter(clip => clip.id !== id);
    if (selectedClipId === id) {
      selectedClipId = null;
      $("videoUpdateClip").disabled = true;
      setPreview(null);
    }
    renderTimeline();
    persist();
  }
  async function addClip() {
    const asset = selectedAsset();
    if (!asset) return setStatus("Import a video into the active project first.", true);
    const video = $("videoPreviewWrap").querySelector("video");
    let duration = video?.duration;
    if (!Number.isFinite(duration) || duration <= 0) {
      const temp = document.createElement("video");
      temp.preload = "metadata";
      const url = URL.createObjectURL(asset.blob);
      duration = await new Promise(resolve => {
        temp.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(temp.duration); };
        temp.onerror = () => { URL.revokeObjectURL(url); resolve(0); };
        temp.src = url;
      });
    }
    const start = seconds($("videoInPoint").value);
    const endRaw = $("videoOutPoint").value.trim();
    const end = endRaw === "" ? duration : seconds(endRaw);
    if (!Number.isFinite(duration) || duration <= 0) return setStatus("Could not read video duration in this browser.", true);
    if (start >= end || end > duration + 0.05) return setStatus("Check the in/out points. The out point must be after the in point and within the source duration.", true);
    const clip = { id: makeId(), assetId: asset.id, label: $("videoClipLabel").value.trim() || asset.name, inPoint: start, outPoint: Math.min(end, duration) };
    clips.push(clip);
    selectedClipId = clip.id;
    selectClip(clip.id);
    renderTimeline();
    const ok = await persist();
    setStatus(ok ? "Clip added. Original footage is unchanged; edit instructions are saved locally." : "Clip added in memory, but the sequence could not be saved.", !ok);
  }
  async function updateClip() {
    const clip = selectedClip();
    const asset = selectedAsset();
    if (!clip || !asset) return;
    const start = seconds($("videoInPoint").value);
    const end = seconds($("videoOutPoint").value);
    if (!(end > start)) return setStatus("The out point must be greater than the in point.", true);
    const sourceVideo = $("videoPreviewWrap").querySelector("video");
    if (sourceVideo && Number.isFinite(sourceVideo.duration) && end > sourceVideo.duration) return setStatus("The out point exceeds the selected source duration.", true);
    clip.assetId = asset.id;
    clip.inPoint = start;
    clip.outPoint = end;
    clip.label = $("videoClipLabel").value.trim() || asset.name;
    renderTimeline();
    const ok = await persist();
    setStatus(ok ? "Selected clip updated and saved." : "Changes could not be saved.", !ok);
  }
  function exportEdl() {
    const payload = {
      format: "AQUARELLE_VIDEO_EDIT_DECISION_LIST",
      version: 1,
      projectId: projectId(),
      exportedAt: new Date().toISOString(),
      renderedVideo: false,
      clips: clips.map((clip, index) => ({
        order: index + 1,
        sourceAssetId: clip.assetId,
        sourceName: assets.find(asset => asset.id === clip.assetId)?.name || null,
        label: clip.label,
        inPointSeconds: clip.inPoint,
        outPointSeconds: clip.outPoint,
        durationSeconds: Math.max(0, clip.outPoint - clip.inPoint)
      }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "aquarelle-video-edit-list.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Edit decision list exported. This is not a rendered video file.");
  }
  async function refresh() {
    await window.AquarelleMediaVault.ready();
    assets = await window.AquarelleMediaVault.list();
    clips = await readSequence(projectId());
    selectedClipId = null;
    renderSources();
    renderTimeline();
    $("videoUpdateClip").disabled = true;
    setPreview(null);
  }
  async function init() {
    try {
      await openDb();
      await window.AquarelleMediaVault.ready();
      await refresh();
      $("videoSourceSelect").addEventListener("change", () => {
        selectedAssetId = $("videoSourceSelect").value || null;
        const asset = selectedAsset();
        setPreview(asset);
        $("videoUpdateClip").disabled = true;
      });
      $("videoAddClip").addEventListener("click", addClip);
      $("videoUpdateClip").addEventListener("click", updateClip);
      $("videoExportEdl").addEventListener("click", exportEdl);
      $("videoClearTimeline").addEventListener("click", async () => {
        if (!clips.length) return;
        if (!window.confirm("Clear the edit timeline for this project? Original media files will not be removed.")) return;
        clips = []; selectedClipId = null; renderTimeline(); setPreview(null); $("videoUpdateClip").disabled = true; await persist();
      });
      document.querySelectorAll('[data-view="video"]').forEach(button => button.addEventListener("click", refresh));
      window.addEventListener("aquarelle-project-changed", refresh);
      window.addEventListener("aquarelle-media-updated", refresh);
      window.addEventListener("pagehide", () => { if (previewUrl) URL.revokeObjectURL(previewUrl); });
    } catch (error) {
      setStatus("Video editing desk unavailable: " + (error.message || "local storage error"), true);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
