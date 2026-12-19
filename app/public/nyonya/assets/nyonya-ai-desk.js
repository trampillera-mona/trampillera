/* Shared NYONYA Intelligence panel — model replies are server-routed and workspace-gated. */
(()=> {
  if (document.getElementById("ny-ai-launcher")) return;
  const launcher=document.createElement("button");
  launcher.type="button"; launcher.id="ny-ai-launcher"; launcher.className="ny-ai-launcher";
  launcher.setAttribute("aria-controls","ny-ai-panel"); launcher.setAttribute("aria-expanded","false");
  launcher.innerHTML='<span class="ny-ai-launcher-mark" aria-hidden="true">✦</span><span>NAN &amp; TARTUFINI</span>';
  const panel=document.createElement("section");
  panel.id="ny-ai-panel"; panel.className="ny-ai-panel"; panel.hidden=true;
  panel.setAttribute("role","dialog"); panel.setAttribute("aria-modal","false"); panel.setAttribute("aria-labelledby","ny-ai-title");
  panel.innerHTML='<header class="ny-ai-head"><div><p class="ny-ai-kicker">NYONYA Intelligence</p><h2 class="ny-ai-title" id="ny-ai-title">Your hospitality companions</h2><p class="ny-ai-subtitle">NAN · Guest companion &nbsp;|&nbsp; TARTUFINI · Knowledge steward</p></div><button class="ny-ai-close" type="button" aria-label="Close assistant panel">×</button></header><div class="ny-ai-body"><div class="ny-ai-characters"><div class="ny-ai-character"><strong>🐘 NAN</strong><span>A curious, friendly guide to dishes, local culture and the NYONYA experience.</span></div><div class="ny-ai-character"><strong>🍄 TARTUFINI</strong><span>Keeps knowledge careful, sourced and respectful of culinary heritage.</span></div></div><div class="ny-ai-status" role="status" aria-live="polite"><strong>NYONYA GastroMind</strong><p>Ask a question. The server will use an approved model route if one is configured. Verified menu, allergen, stock and booking records are not connected yet.</p></div><div class="ny-ai-messages" aria-live="polite" aria-label="Conversation"></div><form class="ny-ai-form"><label class="ny-ai-sr" for="ny-ai-input">Your question</label><textarea id="ny-ai-input" rows="2" maxlength="1600" placeholder="Ask NAN about a dish, culture or dining experience…" required></textarea><button class="ny-ai-send" type="submit">Send question</button></form><p class="ny-ai-foot">JARVISER Core governs routing and workspace access. Never rely on an AI reply for allergy safety; confirm with restaurant staff.</p></div>';
  document.body.append(launcher,panel);
  const close=panel.querySelector(".ny-ai-close"),form=panel.querySelector(".ny-ai-form");
  const input=panel.querySelector("#ny-ai-input"),messages=panel.querySelector(".ny-ai-messages"),status=panel.querySelector(".ny-ai-status"),send=panel.querySelector(".ny-ai-send");
  const path=location.pathname;
  const workspace=path.includes("/restaurant/admin/")?"administration":path.includes("/restaurant/tablet/")?"staff":path.includes("/restaurant/management/")?"management":path.includes("/academy/")?"academy":"guest";
  const locale=new URLSearchParams(location.search).get("lang")||document.documentElement.lang||"en";
  const history=[];
  function setOpen(open){panel.hidden=!open;launcher.setAttribute("aria-expanded",String(open));if(open)input.focus();else launcher.focus();}
  function addMessage(role,text){const row=document.createElement("div");row.className="ny-ai-message "+role;const label=document.createElement("strong");label.textContent=role==="user"?"You":role==="assistant"?"NAN / NYONYA Intelligence":"Notice";const body=document.createElement("p");body.textContent=text;row.append(label,body);messages.append(row);messages.scrollTop=messages.scrollHeight;}
  launcher.addEventListener("click",()=>setOpen(panel.hidden));
  close.addEventListener("click",()=>setOpen(false));
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!panel.hidden)setOpen(false);});
  form.addEventListener("submit",async event=>{
    event.preventDefault();const message=input.value.trim();if(!message)return;
    addMessage("user",message);history.push({role:"user",content:message});input.value="";send.disabled=true;send.textContent="Connecting…";
    status.querySelector("p").textContent="Checking workspace access and approved model availability…";
    try{
      const response=await fetch("/api/nyonya/intelligence/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({workspace,message,locale,history:history.slice(-10)})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(data.error||"The assistant is currently unavailable.");
      addMessage("assistant",data.reply||"No reply was returned.");history.push({role:"assistant",content:data.reply||""});if(history.length>10)history.splice(0,history.length-10);
      status.querySelector("p").textContent="Reply received via "+data.provider+" · "+data.model+". Restaurant live data: NOT CONNECTED.";
    }catch(error){
      addMessage("notice",error.message);
      status.querySelector("p").textContent="No answer was generated. Check your workspace sign-in and the approved AI provider configuration.";
    }finally{send.disabled=false;send.textContent="Send question";input.focus();}
  });
})();
