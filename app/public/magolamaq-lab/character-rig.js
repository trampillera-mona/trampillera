/* MAGOLAMAQ Character-Aware Rig Desk v0.1
 * Manual 2D landmark authoring prototype. No automatic detection or motion inference.
 */
(() => {
  "use strict";
  const desk=document.querySelector(".mvd-view");
  if(!desk || desk.querySelector("#mcr-panel")) return;
  const panel=document.createElement("section");
  panel.id="mcr-panel";
  panel.className="mvd-panel mcr-panel";
  panel.innerHTML=`
    <div class="mvd-panel-head"><div><span class="section-kicker">05 / CHARACTER-AWARE ANIMATION</span><h3>Character Rig · Landmark Editor</h3></div><span class="mvd-mini-state">MANUAL RIG · PROTOTYPE</span></div>
    <p class="mvd-note">Place the joint markers over the character. Drag each marker to the correct position. This creates a reusable 2D rig blueprint; it does not detect a character or animate the source image yet.</p>
    <div class="mcr-layout">
      <div class="mcr-stage" id="mcr-stage"><div class="mcr-empty" id="mcr-empty">UPLOAD AN IMAGE ABOVE TO START RIGGING</div><img id="mcr-image" alt="Character rig source" hidden><svg id="mcr-svg" viewBox="0 0 1000 562" preserveAspectRatio="none" aria-label="Editable character joint landmarks"></svg></div>
      <div class="mcr-tools">
        <div class="mcr-legend"><span><i class="mcr-dot"></i> Joint landmark</span><span><i class="mcr-line"></i> Rig connection</span></div>
        <label>CHARACTER ID<input id="mcr-name" value="character-01" maxlength="64"></label>
        <label>RIG PRESET<select id="mcr-preset"><option value="human">Human · full body</option><option value="upper">Human · upper body</option><option value="face">Face landmarks</option></select></label>
        <div class="mcr-joint-list" id="mcr-joint-list"></div>
        <div class="mcr-actions"><button type="button" class="secondary" id="mcr-reset">RESET LANDMARKS</button><button type="button" class="primary" id="mcr-export">EXPORT RIG JSON</button></div>
        <div class="mcr-state" id="mcr-state">WAITING FOR SOURCE IMAGE · MANUAL LANDMARKS</div>
      </div>
    </div>
    <p class="mvd-note">NEXT REQUIRED LAYER: connected person segmentation, pose/face landmark inference, mask refinement, motion solver and inpainting. The current local renderer remains a separate camera/parallax mode.</p>`;
  const output=desk.querySelector(".mvd-output-panel");
  if(output) output.after(panel); else desk.appendChild(panel);
  const $=id=>panel.querySelector("#"+id);
  const presets={
    human:[["head","Head",50,13],["neck","Neck",50,25],["shoulderL","L shoulder",39,29],["shoulderR","R shoulder",61,29],["elbowL","L elbow",32,45],["elbowR","R elbow",68,45],["wristL","L wrist",27,59],["wristR","R wrist",73,59],["hip","Hip",50,51],["kneeL","L knee",43,72],["kneeR","R knee",57,72],["ankleL","L ankle",41,94],["ankleR","R ankle",59,94]],
    upper:[["head","Head",50,16],["neck","Neck",50,32],["shoulderL","L shoulder",37,36],["shoulderR","R shoulder",63,36],["elbowL","L elbow",29,57],["elbowR","R elbow",71,57],["wristL","L wrist",23,76],["wristR","R wrist",77,76],["hip","Hip",50,83]],
    face:[["head","Head centre",50,50],["eyeL","L eye",40,44],["eyeR","R eye",60,44],["nose","Nose",50,55],["mouthL","L mouth",44,65],["mouthR","R mouth",56,65],["chin","Chin",50,76]]
  };
  const links={human:[["head","neck"],["neck","shoulderL"],["neck","shoulderR"],["shoulderL","elbowL"],["elbowL","wristL"],["shoulderR","elbowR"],["elbowR","wristR"],["neck","hip"],["hip","kneeL"],["kneeL","ankleL"],["hip","kneeR"],["kneeR","ankleR"]],upper:[["head","neck"],["neck","shoulderL"],["neck","shoulderR"],["shoulderL","elbowL"],["elbowL","wristL"],["shoulderR","elbowR"],["elbowR","wristR"],["neck","hip"]],face:[["eyeL","head"],["eyeR","head"],["nose","head"],["mouthL","nose"],["mouthR","nose"],["mouthL","chin"],["mouthR","chin"]]};
  let points=[];
  const source=desk.querySelector("#mvd-source-preview img");
  function syncImage(){
    const img=desk.querySelector("#mvd-source-preview img");
    if(!img)return;
    $("mcr-image").src=img.src;$("mcr-image").hidden=false;$("mcr-empty").hidden=true;
    draw();
  }
  function reset(){
    points=presets[$("mcr-preset").value].map(([id,label,x,y])=>({id,label,x,y}));
    draw();
  }
  function draw(){
    const svg=$("mcr-svg");svg.replaceChildren();
    const ns="http://www.w3.org/2000/svg";const byId=id=>points.find(p=>p.id===id);
    for(const [a,b] of links[$("mcr-preset").value]){
      const p=byId(a),q=byId(b);if(!p||!q)continue;
      const line=document.createElementNS(ns,"line");line.setAttribute("x1",p.x*10);line.setAttribute("y1",p.y*5.62);line.setAttribute("x2",q.x*10);line.setAttribute("y2",q.y*5.62);line.setAttribute("class","mcr-bone");svg.append(line);
    }
    points.forEach(p=>{
      const g=document.createElementNS(ns,"g");g.setAttribute("class","mcr-handle");g.setAttribute("transform",`translate(${p.x*10} ${p.y*5.62})`);g.dataset.id=p.id;
      const c=document.createElementNS(ns,"circle");c.setAttribute("r","11");const t=document.createElementNS(ns,"text");t.setAttribute("y","-16");t.textContent=p.label;g.append(c,t);svg.append(g);

    });
    $("mcr-joint-list").innerHTML=points.map(p=>`<div><span>${p.label}</span><code>${p.x.toFixed(1)}%, ${p.y.toFixed(1)}%</code></div>`).join("");
  }
  let activePoint=null;
  const svg=$("mcr-svg");
  svg.addEventListener("pointerdown",e=>{const handle=e.target.closest(".mcr-handle");if(!handle)return;activePoint=points.find(p=>p.id===handle.dataset.id);if(activePoint){svg.setPointerCapture(e.pointerId);e.preventDefault();}});
  svg.addEventListener("pointermove",e=>{if(!activePoint)return;const rect=svg.getBoundingClientRect();activePoint.x=Math.max(0,Math.min(100,(e.clientX-rect.left)/rect.width*100));activePoint.y=Math.max(0,Math.min(100,(e.clientY-rect.top)/rect.height*100));draw();});
  const stopDrag=()=>{if(activePoint)$("mcr-state").textContent="LANDMARKS EDITED · EXPORT RIG JSON TO SAVE";activePoint=null;};
  svg.addEventListener("pointerup",stopDrag);svg.addEventListener("pointercancel",stopDrag);
  $("mcr-preset").addEventListener("change",reset);
  $("mcr-reset").addEventListener("click",reset);
  $("mcr-export").addEventListener("click",()=>{
    const payload={schema:"magolamaq.character-rig/v1",status:"MANUAL_RIG_BLUEPRINT",characterId:$("mcr-name").value.trim()||"character-01",sourceImage:desk.querySelector("#mvd-file")?.files?.[0]?.name||null,preset:$("mcr-preset").value,landmarks:points,connections:links[$("mcr-preset").value],capabilities:{automaticDetection:false,segmentation:false,poseInference:false,independentAnimation:false},createdAt:new Date().toISOString()};
    const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=payload.characterId+"-rig.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    $("mcr-state").textContent="RIG BLUEPRINT EXPORTED · MANUAL PROTOTYPE";
  });
  const file=desk.querySelector("#mvd-file");file?.addEventListener("change",()=>setTimeout(syncImage,30));
  desk.querySelector("#mvd-remove-image")?.addEventListener("click",()=>{$("mcr-image").hidden=true;$("mcr-empty").hidden=false;$("mcr-svg").replaceChildren();$("mcr-state").textContent="SOURCE REMOVED";});
  reset();syncImage();
})();