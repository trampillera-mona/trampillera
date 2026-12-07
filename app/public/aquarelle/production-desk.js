/* AQUARELLE Production Desk 1.0 — permission-based local camera sources and operator recording. */
(() => {
  "use strict";
  const KEY = "aquarelle-source-registry-v1";
  const $ = id => document.getElementById(id);
  let stream = null, recorder = null, chunks = [], activeDeviceId = "";
  const status = (message, error = false) => {
    const el = $("productionStatus");
    if (el) { el.textContent = message; el.style.color = error ? "#e0a17f" : ""; }
  };
  const readRegistry = () => { try { const value = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(value) ? value : []; } catch { return []; } };
  const saveRegistry = list => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };
  function stopCamera() {
    if (recorder && recorder.state !== "inactive") recorder.stop();
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null; activeDeviceId = "";
    const video = $("operatorCameraPreview"); if (video) video.srcObject = null;
    if ($("cameraStart")) $("cameraStart").disabled = false;
    if ($("cameraStop")) $("cameraStop").disabled = true;
    if ($("cameraRecord")) $("cameraRecord").disabled = true;
    if ($("cameraSnapshot")) $("cameraSnapshot").disabled = true;
    if ($("cameraRecordStop")) $("cameraRecordStop").disabled = true;
    if ($("operatorCameraState")) $("operatorCameraState").textContent = "OFFLINE";
  }
  function renderRegistry() {
    const target = $("sourceRegistryList"); if (!target) return;
    const list = readRegistry(); target.replaceChildren();
    if (!list.length) { const empty=document.createElement("div"); empty.className="empty"; empty.textContent="No camera sources discovered yet. Allow camera access, then refresh devices."; target.append(empty); return; }
    list.forEach(source => {
      const row=document.createElement("div"); row.className="video-clip";
      const info=document.createElement("div"), title=document.createElement("strong"), meta=document.createElement("small");
      title.textContent=source.label||"Camera device"; meta.textContent=source.kind+" · "+(source.deviceId===activeDeviceId?"ACTIVE SOURCE":"DISCOVERED");
      info.append(title,meta); row.append(info); target.append(row);
    });
  }
  async function refreshDevices() {
    if (!navigator.mediaDevices?.enumerateDevices) { status("This browser does not expose camera device discovery.",true); return; }
    try {
      const devices=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==="videoinput");
      const select=$("cameraDeviceSelect"), previous=select?.value||activeDeviceId;
      if(select) { select.replaceChildren(); devices.forEach((device,index)=>{const option=document.createElement("option");option.value=device.deviceId;option.textContent=device.label||"Camera "+(index+1);select.append(option);}); if([...select.options].some(o=>o.value===previous))select.value=previous; }
      const registry=devices.map((device,index)=>({id:device.deviceId||"camera-"+index,deviceId:device.deviceId,label:device.label||"Camera "+(index+1),kind:"CAMERA",discoveredAt:new Date().toISOString()}));
      saveRegistry(registry); renderRegistry();
      if($("cameraSourceCount"))$("cameraSourceCount").textContent=devices.length+" camera source(s) discovered";
      status(devices.length?"Source Registry refreshed. "+devices.length+" camera device(s) discovered.":"No camera source is currently available. Connect a camera and refresh.");
    } catch(error) { status("Could not enumerate camera devices: "+error.message,true); }
  }
  async function startCamera() {
    if(!navigator.mediaDevices?.getUserMedia){status("Camera API is unavailable. Use a supported HTTPS browser.",true);return;}
    try {
      const deviceId=$("cameraDeviceSelect")?.value||"";
      stream=await navigator.mediaDevices.getUserMedia({audio:false,video:deviceId?{deviceId:{exact:deviceId},width:{ideal:1280},height:{ideal:720}}:{facingMode:"user",width:{ideal:1280},height:{ideal:720}}});
      activeDeviceId=stream.getVideoTracks()[0]?.getSettings()?.deviceId||deviceId;
      const video=$("operatorCameraPreview"); video.srcObject=stream; await video.play();
      $("cameraStart").disabled=true; $("cameraStop").disabled=false; $("cameraRecord").disabled=false; $("cameraSnapshot").disabled=false;
      $("operatorCameraState").textContent="LIVE PREVIEW";
      await refreshDevices(); renderRegistry();
      status("Camera preview is live. No recording is taking place until you press Record.");
    } catch(error) { stopCamera(); status("Camera permission or device error: "+error.message,true); }
  }
  async function importMedia(blob,name) {
    if(!window.AquarelleMediaVault?.importBlob)throw new Error("Media Vault import is unavailable.");
    await window.AquarelleMediaVault.importBlob(blob,name); status(name+" saved in this browser's active project.");
  }
  async function snapshot() {
    const video=$("operatorCameraPreview");
    if(!video||video.readyState<2||!video.videoWidth)throw new Error("Camera frame is not ready yet.");
    const canvas=document.createElement("canvas");canvas.width=video.videoWidth;canvas.height=video.videoHeight;
    canvas.getContext("2d").drawImage(video,0,0);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
    if(!blob)throw new Error("Could not capture the current camera frame.");
    await importMedia(blob,"aquarelle-camera-"+new Date().toISOString().replace(/[:.]/g,"-")+".png");
  }
  function startRecording() {
    if(!stream||!window.MediaRecorder){status("MediaRecorder is not available for this camera stream.",true);return;}
    const mime=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/webm"].find(type=>MediaRecorder.isTypeSupported(type));
    if(!mime){status("This browser has no supported WebM recording format.",true);return;}
    chunks=[];
    try {
      recorder=new MediaRecorder(stream,{mimeType:mime});
      recorder.ondataavailable=event=>{if(event.data?.size)chunks.push(event.data);};
      recorder.onerror=event=>status("Recording error: "+(event.error?.message||"unknown error"),true);
      recorder.onstop=async()=>{const blob=new Blob(chunks,{type:mime});if(!blob.size){status("Recording returned an empty file.",true);return;}try{await importMedia(blob,"aquarelle-camera-take-"+new Date().toISOString().replace(/[:.]/g,"-")+".webm");}catch(error){status("Recording completed but could not be saved: "+error.message,true);}chunks=[];};
      recorder.start(1000);$("cameraRecord").disabled=true;$("cameraRecordStop").disabled=false;$("operatorCameraState").textContent="RECORDING";
      status("Recording started. Press Stop Recording to save the take to the active project.");
    } catch(error) { status("Could not start recording: "+error.message,true); }
  }
  function stopRecording() {
    if(recorder&&recorder.state!=="inactive"){recorder.stop();$("cameraRecord").disabled=false;$("cameraRecordStop").disabled=true;$("operatorCameraState").textContent="LIVE PREVIEW";}
  }
  function init() {
    $("cameraRefresh")?.addEventListener("click",refreshDevices);
    $("cameraStart")?.addEventListener("click",startCamera);
    $("cameraStop")?.addEventListener("click",stopCamera);
    $("cameraSnapshot")?.addEventListener("click",()=>snapshot().catch(error=>status(error.message,true)));
    $("cameraRecord")?.addEventListener("click",startRecording);
    $("cameraRecordStop")?.addEventListener("click",stopRecording);
    document.querySelector('[data-view="production"]')?.addEventListener("click",refreshDevices);
    navigator.mediaDevices?.addEventListener?.("devicechange",refreshDevices);
    window.addEventListener("pagehide",stopCamera);
    refreshDevices();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
