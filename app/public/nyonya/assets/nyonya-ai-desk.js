/* Shared NYONYA Intelligence panel shell. Live model connection is intentionally not implied. */
(()=> {
  if (document.getElementById("ny-ai-launcher")) return;
  const launcher=document.createElement("button");
  launcher.type="button";
  launcher.id="ny-ai-launcher";
  launcher.className="ny-ai-launcher";
  launcher.setAttribute("aria-controls","ny-ai-panel");
  launcher.setAttribute("aria-expanded","false");
  launcher.innerHTML='<span class="ny-ai-launcher-mark" aria-hidden="true">✦</span><span>NAN &amp; TARTUFINI</span>';
  const panel=document.createElement("section");
  panel.id="ny-ai-panel";
  panel.className="ny-ai-panel";
  panel.hidden=true;
  panel.setAttribute("role","dialog");
  panel.setAttribute("aria-modal","false");
  panel.setAttribute("aria-labelledby","ny-ai-title");
  panel.innerHTML='<header class="ny-ai-head"><div><p class="ny-ai-kicker">NYONYA Intelligence</p><h2 class="ny-ai-title" id="ny-ai-title">Your hospitality companions</h2><p class="ny-ai-subtitle">NAN · Guest companion &nbsp;|&nbsp; TARTUFINI · Knowledge steward</p></div><button class="ny-ai-close" type="button" aria-label="Close assistant panel">×</button></header><div class="ny-ai-body"><div class="ny-ai-characters"><div class="ny-ai-character"><strong>🐘 NAN</strong><span>A curious, friendly guide to dishes, local culture and the NYONYA experience.</span></div><div class="ny-ai-character"><strong>🍄 TARTUFINI</strong><span>Keeps knowledge careful, sourced and respectful of culinary heritage.</span></div></div><div class="ny-ai-status"><strong>Assistant connection is being prepared</strong><p>The panel is available, but live AI replies are not enabled yet. Menu facts, allergens, prices and availability will only be shown after verified data and the approved AI connection are in place.</p></div><p class="ny-ai-foot">Powered by the NYONYA Intelligence design · Governed by JARVISER Core.</p></div>';
  document.body.append(launcher,panel);
  const close=panel.querySelector(".ny-ai-close");
  function setOpen(open){panel.hidden=!open;launcher.setAttribute("aria-expanded",String(open));if(open)close.focus();else launcher.focus();}
  launcher.addEventListener("click",()=>setOpen(panel.hidden));
  close.addEventListener("click",()=>setOpen(false));
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!panel.hidden)setOpen(false);});
})();
