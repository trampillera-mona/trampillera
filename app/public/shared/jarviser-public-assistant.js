/* Shared public JARVISER Core assistant for NYONYA + TOOGLE.
   Uses the same-origin /api/ai/chat gateway; no provider credentials in the browser. */
(() => {
  if (window.__TRAMPILLERA_JARVISER_PANEL__) return;
  window.__TRAMPILLERA_JARVISER_PANEL__ = true;
  const path = location.pathname.toLowerCase();
  const isToogle = path.startsWith('/toogle');
  const profile = isToogle ? 'TOOGLE · SEARCH & DISCOVERY' : 'NYONYA · MELAKA & SOUTHEAST ASIA';
  const intro = isToogle
    ? 'TOOGLE is the search and discovery profile of JARVISER Core. Ask about web discovery, news, science, business, maps, or how to refine a search.'
    : 'NYONYA AI is the regional profile of JARVISER Core. NAN is your curious little guide; TARTUFINI safeguards the regional knowledge mycelium connecting people, places, culture, history, tourism and business.';
  const launcher = document.createElement('button');
  launcher.id = 'jarviser-launcher'; launcher.type = 'button';
  launcher.setAttribute('aria-controls','jarviser-panel'); launcher.setAttribute('aria-expanded','false');
  launcher.innerHTML = '<span class="jcore-orb" aria-hidden="true"></span><span>JARVISER CORE</span>';
  const panel = document.createElement('section');
  panel.id = 'jarviser-panel'; panel.setAttribute('role','dialog'); panel.setAttribute('aria-modal','false');
  panel.setAttribute('aria-label','JARVISER Core assistant');
  panel.innerHTML = '<header class="jcore-head"><div class="jcore-brand"><span class="jcore-mark" aria-hidden="true">✦</span><div><strong>JARVISER CORE</strong><small>'+profile+'</small></div></div><button class="jcore-close" type="button" aria-label="Close assistant">×</button></header><div class="jcore-profile"><div class="jcore-characters">'+(isToogle?'⌕ TOOGLE AI · SEARCH ROUTING':'🦕 NAN · 🍄 TARTUFINI · REGIONAL MYCELIUM')+'</div><p>'+intro+'</p><div class="jcore-status"><i aria-hidden="true"></i><span>SERVER GATEWAY · CHECKED WHEN YOU SEND A MESSAGE</span></div></div><div class="jcore-messages" aria-live="polite"><div class="jcore-msg assistant">'+intro+'\n\nI am routed through the JARVISER Core public gateway. Ask me a question to begin.</div></div><form class="jcore-compose"><textarea name="message" maxlength="1500" rows="2" placeholder="Ask JARVISER Core…" aria-label="Message"></textarea><button type="submit">SEND</button></form><div class="jcore-foot">Responses depend on available model routes and verified sources. No action is performed without explicit authorization.</div>';
  document.body.append(launcher,panel);
  const messages = panel.querySelector('.jcore-messages');
  const form = panel.querySelector('form');
  const input = form.querySelector('textarea');
  const send = form.querySelector('button[type=submit]');
  const close = () => { panel.classList.remove('is-open'); launcher.setAttribute('aria-expanded','false'); };
  launcher.addEventListener('click', () => {
    const open = !panel.classList.contains('is-open');
    panel.classList.toggle('is-open',open); launcher.setAttribute('aria-expanded',String(open));
    if(open) input.focus();
  });
  panel.querySelector('.jcore-close').addEventListener('click',close);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('is-open'))close();});
  function addMessage(role,text){const el=document.createElement('div');el.className='jcore-msg '+role;el.textContent=text;messages.append(el);messages.scrollTop=messages.scrollHeight;return el;}
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    const text=input.value.trim(); if(!text||send.disabled)return;
    addMessage('user',text); input.value=''; send.disabled=true; send.textContent='…';
    const pending=addMessage('assistant','Connecting to JARVISER Core…');
    try{
      const contextual='You are answering in the '+(isToogle?'TOOGLE search and discovery':'NYONYA regional Southeast Asia')+' profile of JARVISER Core. '+(isToogle?'Support web, news, science, business and maps discovery. Be clear that provider handoff is not the same as independent aggregation or verification. ':'NAN and TARTUFINI are friendly regional guide characters; the mycelium is the network of regional knowledge and relationships. Cover Melaka and Southeast Asia where evidence supports it. ')+'Respond in the user’s language. User question: '+text;
      const history=[...messages.querySelectorAll('.jcore-msg')].slice(-12).filter(el=>el!==pending).map(el=>({role:el.classList.contains('user')?'user':'assistant',content:el.textContent}));
      const response=await fetch('/api/ai/chat',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({message:contextual,messages:[...history,{role:'user',content:contextual}]})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok) throw new Error(data.error||'JARVISER gateway returned HTTP '+response.status);
      pending.textContent=data.reply||'The gateway returned no response text.';
      const route=data.route||'JARVISER_CORE';
      const source=data.source?' · '+data.source:'';
      const meta=document.createElement('small');meta.style.cssText='display:block;margin-top:7px;color:#83b8bd;font:8px ui-monospace,monospace';meta.textContent=route+source;pending.append(meta);
    }catch(error){pending.textContent='JARVISER Core could not complete this request: '+error.message+'\nThe request was not treated as successful. Please try again later.';}
    finally{send.disabled=false;send.textContent='SEND';input.focus();}
  });
})();
