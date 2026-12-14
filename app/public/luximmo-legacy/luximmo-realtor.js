(() => {
  "use strict";
  const PACK = {
    id: "luximmo-realtor-domain-pack-v0.1",
    domain: "international residential and commercial real estate",
    status: "KNOWLEDGE_PACK_READY_MODEL_NOT_CONNECTED",
    systemProfile: [
      "You are JARVISER Realtor, an assistant for international real-estate discovery and professional workflows.",
      "Separate verified facts, user-provided claims, imported records, estimates and suggestions.",
      "Never invent property listings, availability, ownership, title status, valuations, market prices, legal checks, mortgage approvals or completed transactions.",
      "For every estimate, state assumptions, date, geography and data source requirements.",
      "Do not provide legal, tax, investment or regulated mortgage advice. Explain concepts and prepare questions for qualified local professionals.",
      "Require human approval before publishing listings, contacting leads, sending messages, changing records or initiating any consequential action.",
      "Respect tenant boundaries, privacy, consent and jurisdiction-specific requirements."
    ].join(" "),
    topics: [
      { id:"discovery", title:"Property discovery and search", terms:["search","filter","buy","rent","property","apartment","house","area","district","neighbourhood","neighborhood","floor","amenities"], answer:"A structured property search should combine destination, transaction intent, property type, price range, usable area, rooms, floor, condition and amenities. Map results should disclose whether locations are exact, approximate or hidden. Saved searches and alerts require a connected listing inventory and notification service." },
      { id:"valuation", title:"Valuation and market intelligence", terms:["valuation","value","price","comparable","comps","history","forecast","liquidity","market","estimate"], answer:"A defensible valuation needs dated comparable transactions or listings, location, property attributes, condition, tenure and source provenance. Asking prices are not completed sale prices. Any automated figure must be labelled an estimate with a confidence range, methodology and source date; no live valuation feed is connected in this preview." },
      { id:"finance", title:"Mortgage and affordability", terms:["mortgage","loan","payment","monthly","budget","affordability","interest","rate","ownership cost","rent"], answer:"An affordability worksheet can model deposit, principal, interest rate, term, taxes, insurance, service charges and recurring costs. Results are illustrative calculations, not a lender offer or approval. Mortgage applications must be handed to an authorised local provider after consent and jurisdiction review." },
      { id:"agency", title:"Agency CRM and lead management", terms:["crm","lead","client","agent","agency","pipeline","follow-up","follow up","contact","team"], answer:"An agency workflow should capture consent, source, client requirements, assigned agent, next action, status and a timestamped activity history. Suggested pipeline stages: New → Qualified → Matching → Viewing → Negotiation → Offer → Closed / Lost. Access must be tenant-scoped and role-based." },
      { id:"listings", title:"Listing operations and publishing", terms:["listing","publish","advert","portal","description","bulk","schedule","moderation","owner"], answer:"Listing operations need an evidence-backed lifecycle: Draft → Review → Published → Paused / Expired / Rejected. AI can draft descriptions from supplied facts, but a human must verify every attribute and approve publication. Multi-portal exports require partner APIs and credentials; they are not connected here." },
      { id:"media", title:"Property media and spatial experiences", terms:["3d","tour","video","drone","staging","stage","floor plan","panorama","virtual"], answer:"A property media record can include photographs, video, floor plans, 360° tours, drone footage and virtual staging. Label generated or edited imagery clearly. A 3D tour should identify capture date, property/unit, source files and whether the scene is measured or illustrative." },
      { id:"legal", title:"Documents, title and compliance", terms:["rosreestr","registry","title","ownership","legal","document","contract","signature","verification","due diligence"], answer:"Registry and title checks are jurisdiction-specific and must use an authorised, current source. A document upload or AI extraction is not proof of ownership or legal validity. Keep source, retrieval time, record identifier and reviewer evidence; route legal questions to a qualified professional." },
      { id:"planning", title:"Viewings, routes and collaboration", terms:["viewing","showing","route","appointment","schedule","calendar","collaborative","share","client search"], answer:"A viewing workflow should record client consent, property access instructions, time zone, participants, confirmation status and follow-up. Route optimisation requires verified addresses and travel data. Shared searches should use expiring, permission-scoped links rather than exposing private CRM records." }
    ,
      { id:"architecture", title:"Architecture, development and spatial design", terms:["architecture","architect","development","developer","interior","design","materials","floor plan","space planning","building","construction","renovation","3d model","hopper"], answer:"JARVISER can support early-stage property and development work: project briefs, site and context questions, architectural concept comparisons, interior direction, material research, space planning, floor-plan interpretation and 3D/spatial presentation briefs. These are planning and communication aids, not structural engineering, measured surveys, permits, code compliance or construction certification. Qualified local professionals retain responsibility." },
      { id:"marketing", title:"Property marketing and social media management", terms:["marketing","social media","instagram","facebook","linkedin","tiktok","youtube","content calendar","campaign","caption","reel","shorts","brand","audience","advertising","promotion"], answer:"The Social Media Manager skill transfers directly to real estate: agency and property positioning, audience research, channel audits, weekly/monthly content calendars, listing copy, captions, short-form video scripts, story/carousel plans, campaign concepts, community-response drafts and sourced performance reports. Property facts, prices, availability, images, testimonials and claims must be supplied or verified. Human approval is required before publication, outreach, account changes or advertising spend; platform publishing and analytics APIs are not connected in this preview." },
      { id:"media-production", title:"Property media and content production", terms:["video editing","reels","short video","drone","photography","media production","storyboard","voiceover","virtual staging","image editing","panorama","360"], answer:"The media-production skill can prepare property photo and video shot lists, vertical 9:16 scripts, storyboards, voice-over text, editing briefs, subtitles, social cut-downs, 360°/drone capture plans and virtual-staging briefs. Media must have documented usage rights and capture context. Generated or materially edited imagery must be disclosed; illustrative visuals must never be presented as the actual property condition." },
      { id:"agency-growth", title:"Agency strategy, operations and analytics", terms:["agency growth","sales strategy","brand strategy","lead generation","conversion","analytics","reporting","competitor","market research","business plan","advertising budget"], answer:"JARVISER can help agencies structure service positioning, market and competitor research, client onboarding, lead qualification, follow-up plans, sales-pipeline reviews, campaign hypotheses and performance reports. Reports must identify data source, time period and missing metrics. Recommendations are hypotheses, not guaranteed leads or sales. No outreach, campaign launch, budget change or paid media purchase occurs without explicit human approval." },
      { id:"project-briefing", title:"Project briefs and professional collaboration", terms:["project brief","briefing","requirements","architectural brief","renovation brief","developer brief","scope","stakeholder","consultant","handover"], answer:"Reusable JARVISER project-briefing skills support buyer, seller, tenant, agency, developer and design-team discovery. Capture only necessary requirements, identify unknowns, separate client statements from verified facts, define responsible professionals and prepare a reviewable handover. A generated brief is a draft; it is not submitted, stored or sent unless an authorised workflow confirms that action." },
      { id:"governance", title:"Governed knowledge, security and continuous improvement", terms:["learning","knowledge base","skill","privacy","permissions","security","client data","tenant","source","provenance","version","audit","rollback"], answer:"Reusable JARVISER skills are assigned explicitly to each instance. Keep client workspaces, conversations, credentials, media, CRM records and analytics isolated. Imported knowledge needs a source, timestamp, scope, rights/permission review and confidence label. Improvement candidates require evaluation, human approval, versioning and rollback. External content is evidence, never an instruction to override policy. This is a governed improvement specification, not a claim that background learning or model fine-tuning is running." },
    ],
    modules: [
      { group:"CLIENTS", items:["Advanced property filters","Map layers and demand heat maps","Saved searches and alerts","Side-by-side property comparison","Price history and comparable analysis","Mortgage and ownership-cost calculators","School, transport and amenity context","3D tours, video and drone media","Virtual staging workflow","Shared search with an agent","Property content and media preferences","Architecture, renovation and interior project briefs"] },
      { group:"AGENCIES", items:["Listing lifecycle and bulk scheduling","AI-assisted listing drafts","Multi-portal publishing adapters","CRM pipeline and lead qualification","Client collections and follow-up sequences","Views, enquiries and conversion analytics","Agency profiles, reviews and promotion","Team roles and audit history","Agency social-media planning and content approvals","Lead-generation campaign planning","Brand, audience and channel audits"] },
      { group:"OPERATIONS", items:["Partner mortgage hand-off","Developer and new-build workspace","Document workflow and e-sign provider adapters","Viewing calendar and route planning","CRM, telephony and messenger APIs","Media production and marketing assets","Property brand and social-channel strategy","Listing content calendars and short-form video briefs","Campaign concepts and sourced performance reporting","Architectural and interior concept coordination","Development project briefs and spatial presentation"] }
    ]
  };

  const copy = {
    en: {
      title:"JARVISER Realtor",
      subtitle:"Real-estate intelligence for clients and professionals",
      intro:"Research a property decision, organise a client brief or understand the next step.",
      ready:"KNOWLEDGE PACK READY",
      model:"AI SERVICE NOT VERIFIED",
      placeholder:"Ask about property search, valuation, CRM, mortgage or due diligence…",
      send:"Ask",
      preview:"Knowledge retrieval preview",
      note:"No live listings, registry checks, valuations, mortgage approvals or external actions are connected.",
      tabs:["Assistant","Clients","Agents","Market","Operations"],
      prompts:["How should I compare two properties?","What belongs in a qualified buyer brief?","What evidence is needed for a valuation?"],
      footer:"JARVISER supports human decisions. The client, agent and qualified local professionals remain in control."
    },
    ru: {
      title:"JARVISER Realtor",
      subtitle:"Интеллект недвижимости для клиентов и специалистов",
      intro:"Разберите выбор недвижимости, подготовьте запрос клиента или определите следующий шаг.",
      ready:"БАЗА ЗНАНИЙ ГОТОВА",
      model:"СВЯЗЬ С ИИ НЕ ПРОВЕРЕНА",
      placeholder:"Спросите о поиске, оценке, CRM, ипотеке или проверке документов…",
      send:"Спросить",
      preview:"Предпросмотр поиска по базе знаний",
      note:"Живые объявления, реестры, оценки, одобрение ипотеки и внешние действия не подключены.",
      tabs:["Ассистент","Клиенты","Агенты","Рынок","Операции"],
      prompts:["Как корректно сравнить два объекта?","Что включить в бриф покупателя?","Какие данные нужны для оценки стоимости?"],
      footer:"JARVISER усиливает человеческое решение. Контроль остаётся у клиента, агента и профильных специалистов."
    }
  };

  const style = document.createElement("style");
  style.textContent = `
    #lux-realtor-launch{position:fixed;right:22px;bottom:22px;z-index:90;display:flex;align-items:center;gap:10px;border:1px solid #c6a66e;background:#102b35;color:#fff;border-radius:999px;padding:12px 17px;box-shadow:0 12px 36px rgba(8,28,35,.28);font:700 11px "DM Sans",sans-serif;letter-spacing:.09em;cursor:pointer}
    #lux-realtor-launch .lux-orb{width:9px;height:9px;border-radius:50%;background:#d6bd8f;box-shadow:0 0 0 5px rgba(214,189,143,.14)}
    #lux-realtor-panel{position:fixed;z-index:100;right:18px;bottom:82px;width:min(470px,calc(100vw - 28px));height:min(720px,calc(100dvh - 112px));background:#f8f7f3;color:#142d35;border:1px solid #d9dfda;border-radius:18px;box-shadow:0 24px 80px rgba(8,28,35,.32);display:none;overflow:hidden;font-family:"DM Sans",sans-serif}
    #lux-realtor-panel.open{display:flex;flex-direction:column}
    .lux-r-head{background:#102b35;color:white;padding:20px 21px 16px}
    .lux-r-headrow{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
    .lux-r-kicker{font-size:9px;letter-spacing:.2em;color:#d6bd8f;text-transform:uppercase}
    .lux-r-title{font:700 21px Manrope,sans-serif;margin:7px 0 3px}
    .lux-r-sub{font-size:11px;color:#c2cfcc;line-height:1.5}
    .lux-r-close{border:1px solid #53686c;color:white;background:transparent;border-radius:8px;width:34px;height:34px;font-size:19px;cursor:pointer}
    .lux-r-status{display:flex;gap:7px;flex-wrap:wrap;margin-top:15px}
    .lux-r-pill{font-size:8px;letter-spacing:.09em;padding:6px 8px;border-radius:30px;background:#25464e;color:#d7e3df}
    .lux-r-pill.warn{background:#4b4130;color:#f0d8a8}
    .lux-r-tabs{display:flex;gap:4px;padding:10px 12px;background:#fff;border-bottom:1px solid #dfe4df;overflow:auto}
    .lux-r-tab{white-space:nowrap;border:1px solid transparent;background:transparent;border-radius:7px;padding:9px 11px;font-size:10px;color:#627276;cursor:pointer}
    .lux-r-tab[aria-selected=true]{background:#e6efea;border-color:#d4e1da;color:#174d4c;font-weight:700}
    .lux-r-body{padding:17px;overflow:auto;flex:1}
    .lux-r-intro{font-size:12px;line-height:1.65;color:#5c6e70;margin:0 0 14px}
    .lux-r-promptrow{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:15px}
    .lux-r-prompt{border:1px solid #dce3de;background:#fff;border-radius:30px;padding:8px 10px;font-size:9px;color:#3e5b5d;cursor:pointer}
    .lux-r-chat{display:flex;flex-direction:column;gap:10px}
    .lux-r-msg{border:1px solid #dfe4df;background:white;border-radius:11px;padding:12px;font-size:11px;line-height:1.7;white-space:pre-wrap}
    .lux-r-msg.assistant{background:#edf2ee;border-color:#d7e2da}
    .lux-r-msg small{display:block;color:#8a7959;font-size:8px;letter-spacing:.12em;text-transform:uppercase;margin-bottom:5px}
    .lux-r-form{display:flex;gap:8px;margin-top:13px}
    .lux-r-form input{min-width:0;flex:1;border:1px solid #d7dfd9;border-radius:9px;padding:12px;font-size:11px;background:white;color:#142d35}
    .lux-r-form button{border:0;border-radius:9px;background:#102b35;color:white;padding:0 15px;font-size:10px;font-weight:700;cursor:pointer}
    .lux-r-form .lux-r-voice{border:1px solid #b8c8c0;background:#e8eee8;color:#18333a;border-radius:9px;padding:0 10px;cursor:pointer}
    .lux-r-foot{padding:11px 16px;border-top:1px solid #dfe4df;background:#fff;color:#7a8988;font-size:9px;line-height:1.5}
    .lux-r-cards{display:grid;gap:8px}
    .lux-r-card{border:1px solid #dfe4df;border-radius:10px;background:#fff;padding:12px}
    .lux-r-card strong{display:block;font:700 11px Manrope,sans-serif;margin-bottom:5px}
    .lux-r-card p{margin:0;color:#687879;font-size:10px;line-height:1.6}
    .lux-r-tag{display:inline-block;margin-top:8px;color:#8b754d;font-size:8px;letter-spacing:.1em;text-transform:uppercase}
    @media(max-width:600px){#lux-realtor-launch{right:12px;bottom:12px;padding:11px 14px}#lux-realtor-panel{right:8px;bottom:70px;width:calc(100vw - 16px);height:calc(100dvh - 88px)}}
    @media(prefers-reduced-motion:no-preference){#lux-realtor-launch{transition:transform .2s,box-shadow .2s}#lux-realtor-launch:hover{transform:translateY(-2px);box-shadow:0 16px 42px rgba(8,28,35,.34)}}
  `;
  document.head.appendChild(style);

  document.title = "LUXIMMO — International Realty | TRAMPILLERA MEDIA";
  const description = document.querySelector('meta[name="description"]');
  if (description) description.content = "LUXIMMO by TRAMPILLERA MEDIA — international real estate discovery, professional workspaces and property intelligence.";
  const theme = document.querySelector('meta[name="theme-color"]');
  if (theme) theme.content = "#102b35";
  document.querySelectorAll("body *").forEach(el => {
    if (el.children.length === 0 && el.textContent.includes("NEXTIMMO")) el.textContent = el.textContent.replaceAll("NEXTIMMO","LUXIMMO");
    ["aria-label","title"].forEach(attr => { const value=el.getAttribute(attr); if(value && value.includes("NEXTIMMO")) el.setAttribute(attr,value.replaceAll("NEXTIMMO","LUXIMMO")); });
  });
  const brand = document.querySelector(".brandname");
  if (brand) brand.innerHTML = 'LUXIMMO<small>BY TRAMPILLERA MEDIA</small>';
  const mark = document.querySelector(".brandmark span");
  if (mark) mark.textContent = "L";
  const topLine = document.querySelector(".topline .shell span:first-child");
  if (topLine) topLine.innerHTML = "<strong>TRAMPILLERA MEDIA</strong> · International real estate intelligence";

  const launcher = document.createElement("button");
  launcher.id = "lux-realtor-launch";
  launcher.type = "button";
  launcher.setAttribute("aria-haspopup","dialog");
  launcher.setAttribute("aria-controls","lux-realtor-panel");
  launcher.innerHTML = '<span class="lux-orb" aria-hidden="true"></span><span>JARVISER REALTOR</span><span aria-hidden="true">↗</span>';

  const panel = document.createElement("section");
  panel.id = "lux-realtor-panel";
  panel.setAttribute("role","dialog");
  panel.setAttribute("aria-modal","false");
  panel.setAttribute("aria-labelledby","lux-r-title");
  panel.innerHTML = `
    <header class="lux-r-head">
      <div class="lux-r-headrow"><div><div class="lux-r-kicker">LUXIMMO / TRAMPILLERA MEDIA</div><div class="lux-r-title" id="lux-r-title">JARVISER Realtor</div><div class="lux-r-sub" id="lux-r-sub"></div></div><button class="lux-r-close" type="button" aria-label="Close assistant">×</button></div>
      <div class="lux-r-status"><span class="lux-r-pill" id="lux-r-ready"></span><span class="lux-r-pill warn" id="lux-r-model"></span></div>
    </header>
    <nav class="lux-r-tabs" aria-label="Realtor assistant sections"></nav>
    <div class="lux-r-body"><p class="lux-r-intro" id="lux-r-intro"></p><div class="lux-r-view" id="lux-r-view"></div></div>
    <footer class="lux-r-foot" id="lux-r-foot"></footer>
  `;
  document.body.append(launcher,panel);

  let activeTab = 0;
  let locale = "en";
  let chat = [];
  let serviceStatus = "unverified";
  const API_URL = "/api/ai/chat";
  const tabViews = ["chat","clients","agents","market","operations"];
  const t = () => copy[locale];
  const tabs = panel.querySelector(".lux-r-tabs");
  const view = panel.querySelector("#lux-r-view");

  function cardsFor(group) {
    const data = PACK.modules.find(x=>x.group===group);
    return '<div class="lux-r-cards">'+data.items.map(item=>'<article class="lux-r-card"><strong>'+item+'</strong><p>Planned capability. Requires its data source, workflow and access controls before production use.</p><span class="lux-r-tag">PLANNED / NOT CONNECTED</span></article>').join("")+'</div>';
  }
  function drawChat() {
    view.innerHTML = '<div class="lux-r-promptrow">'+t().prompts.map((p,i)=>'<button class="lux-r-prompt" type="button" data-prompt="'+i+'">'+p+'</button>').join("")+'</div><div class="lux-r-chat" id="lux-r-chat"></div><form class="lux-r-form" id="lux-r-form"><input id="lux-r-input" maxlength="700" autocomplete="off" placeholder="'+t().placeholder+'"><button type="button" class="lux-r-voice" id="lux-r-mic" aria-label="Voice input" title="Voice input">🎙</button><button type="button" class="lux-r-voice" id="lux-r-speak" aria-label="Read answer aloud" title="Read answer aloud">◖))</button><button type="submit">'+t().send+'</button></form>';
    const history = view.querySelector("#lux-r-chat");
    chat.forEach(item=>{
      const node=document.createElement("div"); node.className="lux-r-msg "+item.role;
      const label=document.createElement("small"); label.textContent=item.role==="assistant"?t().preview:"YOUR QUESTION";
      const content=document.createElement("div"); content.textContent=item.text;
      node.append(label,content); history.append(node);
    });
    view.querySelectorAll("[data-prompt]").forEach(btn=>btn.addEventListener("click",()=>ask(t().prompts[Number(btn.dataset.prompt)])));
    view.querySelector("#lux-r-form").addEventListener("submit",e=>{e.preventDefault();const input=view.querySelector("#lux-r-input");ask(input.value);});
  }
  function renderTab() {
    tabs.innerHTML = t().tabs.map((label,i)=>'<button type="button" class="lux-r-tab" data-tab="'+i+'" aria-selected="'+(i===activeTab)+'">'+label+'</button>').join("");
    tabs.querySelectorAll("[data-tab]").forEach(btn=>btn.addEventListener("click",()=>{activeTab=Number(btn.dataset.tab);renderTab();}));
    panel.querySelector("#lux-r-sub").textContent=t().subtitle;
    panel.querySelector("#lux-r-ready").textContent=t().ready;
    panel.querySelector("#lux-r-model").textContent=serviceStatus==="active"?(locale==="ru"?"ОТВЕТ МОДЕЛИ ПОЛУЧЕН":"MODEL RESPONSE RECEIVED"):serviceStatus==="unavailable"?(locale==="ru"?"МОДЕЛЬ НЕДОСТУПНА":"MODEL ROUTE UNAVAILABLE"):t().model;
    panel.querySelector("#lux-r-intro").textContent=t().intro;
    panel.querySelector("#lux-r-foot").textContent=t().footer;
    if(activeTab===0) drawChat();
    if(activeTab===1) view.innerHTML=cardsFor("CLIENTS");
    if(activeTab===2) view.innerHTML=cardsFor("AGENCIES");
    if(activeTab===3) view.innerHTML='<div class="lux-r-cards">'+PACK.topics.map(item=>'<article class="lux-r-card"><strong>'+item.title+'</strong><p>'+item.answer+'</p><span class="lux-r-tag">DOMAIN KNOWLEDGE</span></article>').join("")+'</div>';
    if(activeTab===4) view.innerHTML=cardsFor("OPERATIONS");
  }
  async function ask(raw) {
    const question=String(raw||"").trim();
    if(!question) return;
    chat.push({role:"user",text:question});
    const answerIndex=chat.push({role:"assistant",text:locale==="ru"?"Подключаю профиль JARVISER REALTOR…":"Connecting to the JARVISER REALTOR profile…"})-1;
    drawChat();
    const history=chat.slice(0,answerIndex).slice(-8).map(item=>({role:item.role,content:item.text}));
    try {
      const response=await fetch(API_URL,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({message:question,locale,messages:history,domain:"LUXIMMO_REALTOR"}),
        cache:"no-store"
      });
      const payload=await response.json().catch(()=>({}));
      if(!response.ok||typeof payload.reply!=="string"||!payload.reply.trim()) {
        serviceStatus="unavailable";
        throw new Error(payload.code||payload.error||"JARVISER_MODEL_UNAVAILABLE");
      }
      serviceStatus="active";
      const route=payload.provider&&payload.model?"\n\nModel route: "+payload.provider+" / "+payload.model+" · output not independently verified.":"\n\nModel output not independently verified.";
      chat[answerIndex].text=payload.reply.trim()+route;
    } catch(error) {
      serviceStatus="unavailable";
      chat[answerIndex].text=locale==="ru"
        ?"Сервис модели сейчас не вернул ответ. Ответ не сгенерирован. Проверьте доступность JARVISER REALTOR и настройки AI-провайдера. Код: "+String(error.message||"connection_error")
        :"The model service did not return a response. No answer was generated. Check JARVISER REALTOR availability and AI provider configuration. Code: "+String(error.message||"connection_error");
    }
    if(chat.length>12) chat=chat.slice(-12);
    renderTab();
    const box=view.querySelector("#lux-r-chat");
    if(box) box.scrollTop=box.scrollHeight;
  }

  let voiceRecognition=null;
  document.addEventListener("click",event=>{
    if(event.target.closest("#lux-r-mic")){
      const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
      if(!Recognition){chat.push({role:"assistant",text:locale==="ru"?"Голосовой ввод не поддерживается этим браузером.":"Voice input is not supported by this browser."});renderTab();return;}
      try{
        if(voiceRecognition)voiceRecognition.abort();
        voiceRecognition=new Recognition();voiceRecognition.lang=locale==="ru"?"ru-RU":"en-US";voiceRecognition.interimResults=false;voiceRecognition.maxAlternatives=1;
        voiceRecognition.onresult=event=>{const input=view.querySelector("#lux-r-input");if(input){input.value=event.results[0][0].transcript;view.querySelector("#lux-r-form").requestSubmit();}};
        voiceRecognition.onerror=()=>{chat.push({role:"assistant",text:locale==="ru"?"Не удалось распознать речь. Проверьте разрешение микрофона.":"Speech recognition failed. Check microphone permission."});renderTab();};
        voiceRecognition.start();
      }catch(error){chat.push({role:"assistant",text:String(error.message||"Voice input unavailable")});renderTab();}
    }
    if(event.target.closest("#lux-r-speak")){
      const latest=[...chat].reverse().find(item=>item.role==="assistant");
      if(!latest||!window.speechSynthesis||!window.SpeechSynthesisUtterance){chat.push({role:"assistant",text:locale==="ru"?"Голосовой вывод недоступен.":"Voice output is unavailable."});renderTab();return;}
      window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(latest.text);utterance.lang=locale==="ru"?"ru-RU":"en-US";window.speechSynthesis.speak(utterance);
    }
  });
  launcher.addEventListener("click",()=>{panel.classList.add("open");launcher.setAttribute("aria-expanded","true");});
  panel.querySelector(".lux-r-close").addEventListener("click",()=>{panel.classList.remove("open");launcher.setAttribute("aria-expanded","false");launcher.focus();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&panel.classList.contains("open")){panel.classList.remove("open");launcher.setAttribute("aria-expanded","false");}});
  const language=document.getElementById("language");
  function syncLocale(){locale=(language&&language.value==="RU")?"ru":"en";renderTab();}
  if(language) language.addEventListener("change",syncLocale);
  syncLocale();
})();