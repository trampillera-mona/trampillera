(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const storage = {
    get(key, fallback) { try { const value = localStorage.getItem("tmf:" + key); return value === null ? fallback : JSON.parse(value); } catch (_) { return fallback; } },
    set(key, value) { try { localStorage.setItem("tmf:" + key, JSON.stringify(value)); } catch (_) {} }
  };

  const groups = [
    {id:"world",title:"World & Public Affairs",icon:"◎",summary:"International affairs, regions, diplomacy and public policy.",pages:["World News","Europe","North America","Asia Pacific","Middle East","Africa","Politics","Diplomacy","Elections","Society"]},
    {id:"business",title:"Business & Economy",icon:"▥",summary:"Companies, markets, finance, trade and the global economy.",pages:["Business News","Markets","Companies","Finance","Trade & Logistics","Energy","Industry","Entrepreneurship","Real Estate","Economic Policy"]},
    {id:"defence",title:"Defence Industry",icon:"⬡",summary:"Industry, manufacturing, aerospace, naval technology and exhibitions.",pages:["Defence Industry News","Defence Technologies","Manufacturing","Aerospace","Naval Industry","Exhibitions & Events","Industry Directory","Defence Media Day","Defence Media Night"]},
    {id:"maritime",title:"Maritime & Black Sea",icon:"≈",summary:"Ports, shipping, shipbuilding, marine engineering and regional atlases.",pages:["Maritime News","Black Sea","Ports","Shipbuilding","Shipping","Marine Engineering","Port Registry","Maritime Atlas","Offshore & Energy"]},
    {id:"technology",title:"Technology & Science",icon:"⌬",summary:"Technology, AI, science, space, engineering and research.",pages:["Technology","Artificial Intelligence","Science","Space","Engineering","Cybersecurity","Innovation","Research","Digital Infrastructure"]},
    {id:"culture",title:"Culture & Society",icon:"✳",summary:"Culture, people, entertainment, lifestyle and ideas.",pages:["Culture","Society","People","Entertainment","Lifestyle","Books","Arts & Design","Opinion","Interviews"]},
    {id:"investigations",title:"Investigations & Analysis",icon:"⌕",summary:"Long reads, investigations, explainers and editorial analysis.",pages:["Investigations","Analysis","Explainers","Long Reads","Fact Checks","Editorial Columns","Historical Context","Timelines"]},
    {id:"multimedia",title:"Multimedia",icon:"▣",summary:"Video, audio, podcasts, live formats, photography and interactive media.",pages:["Video","Live Broadcasts","Photo Reports","Documentaries","Podcasts","Audio","Infographics","Interactive Stories","Media Collections"]},
    {id:"special-projects",title:"Special Projects",icon:"✧",summary:"Dedicated editorial projects, thematic collections and interactive experiences.",pages:["Special Projects","Editorial Series","Thematic Collections","Interactive Maps","Data Stories","Special Reports","Digital Exhibitions"]},
    {id:"regional",title:"Regions & Local",icon:"⌖",summary:"Regional desks, local reporting and city-focused editorial spaces.",pages:["Regional News","Cities","Odesa & Black Sea","Balkans","Central Europe","Correspondents","Local Reports"]},
    {id:"media-day-night",title:"Media Day / Media Night",icon:"◷",summary:"Studio formats, interviews, programmes and scheduled editorial shows.",pages:["Media Day","Media Night","Studio Programmes","Guest Interviews","Roundtables","Special Broadcasts"]},
    {id:"community",title:"Community & Services",icon:"♧",summary:"Reader services, newsletters, submissions, partners and media contacts.",pages:["Community","Newsletters","Submit a Story","Press Room","Partners","Advertising","Careers","Contact the Newsroom"]}
  ];

  const specialPages = [
    {id:"home",title:"Overview",group:"Platform",icon:"⌂",summary:"The universal media framework overview."},
    {id:"news",title:"Public News",group:"Platform",icon:"▤",summary:"A unified public news environment and editorial section index."},
    {id:"newsroom",title:"Newsroom",group:"Editorial",icon:"✎",summary:"A future editorial workspace for assignments, drafts and publishing."},
    {id:"intelligence",title:"Professional Intelligence",group:"Professional",icon:"⌘",summary:"A separate professional context for research, monitoring and structured information."},
    {id:"photo-gallery",title:"Photo Gallery",group:"Media Library",icon:"▧",summary:"A blank photo gallery and image viewing workspace."},
    {id:"video-gallery",title:"Video Gallery",group:"Media Library",icon:"▷",summary:"A blank video gallery and playback workspace."},
    {id:"audio-library",title:"Audio & Podcasts",group:"Media Library",icon:"♫",summary:"A blank audio library, podcast and playlist workspace."},
    {id:"document-library",title:"Documents",group:"Media Library",icon:"▧",summary:"A document library and viewer container."},
    {id:"brand-studio",title:"Brand Studio",group:"CINDERELLA",icon:"✳",summary:"Brand identities, marks, color systems, typography and brand assets."},
    {id:"design-system",title:"Design System Studio",group:"CINDERELLA",icon:"◈",summary:"Design tokens, components, layout patterns and accessibility standards."},
    {id:"web-studio",title:"Web & Portal Studio",group:"CINDERELLA",icon:"▦",summary:"Website, portal and application-shell blueprints."},
    {id:"editorial-studio",title:"Editorial Studio",group:"CINDERELLA",icon:"✎",summary:"Editorial templates, article structures and publishing workflows."},
    {id:"media-studio",title:"Media Studio",group:"CINDERELLA",icon:"▣",summary:"Media assets, metadata, galleries, audio, video and rights."},
    {id:"governance",title:"Integration & Governance",group:"CINDERELLA",icon:"⌘",summary:"Module boundaries, roles, lifecycle, provenance and governance."},
    {id:"verification",title:"Verification Desk",group:"Professional",icon:"✓",summary:"Source records, evidence, verification states and correction context."},
    {id:"monitoring",title:"Monitoring Desk",group:"Professional",icon:"◉",summary:"A future monitoring and watchlist workspace."},
    {id:"entity-registry",title:"Entity Registry",group:"Professional",icon:"▦",summary:"A structured registry of organizations, people, places and topics."},
    {id:"archive",title:"Media Archive",group:"Platform",icon:"▤",summary:"A searchable archive container for future publications and media."},
    {id:"search",title:"Search",group:"Platform",icon:"⌕",summary:"Search page and index interface."},
    {id:"authors",title:"Authors & Contributors",group:"Editorial",icon:"♙",summary:"Author profiles, contributors and correspondent directory."},
    {id:"analytics",title:"Analytics Desk",group:"Platform",icon:"▥",summary:"Audience and content analytics interface."},
    {id:"distribution",title:"Distribution Desk",group:"Platform",icon:"⇧",summary:"Distribution channels, feeds and newsletter controls."},
    {id:"advertising",title:"Advertising Desk",group:"Commercial",icon:"▣",summary:"Advertising inventory and campaign workspace."},
    {id:"partners",title:"Partner Center",group:"Commercial",icon:"♧",summary:"Partner directory and collaboration workspace."},
    {id:"administration",title:"Administration",group:"Platform",icon:"⚙",summary:"Framework preferences and administration shell."}
  ];

  const routeMap = new Map(specialPages.map(page => [page.id, page]));
  groups.forEach(group => {
    routeMap.set(group.id,{id:group.id,title:group.title,group:"Editorial Verticals",icon:group.icon,summary:group.summary,groupId:group.id,index:0,pages:group.pages});
    group.pages.forEach((name, index) => {
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
      routeMap.set(id,{id,title:name,group:group.title,icon:group.icon,summary:group.summary,groupId:group.id,index:index+1});
    });
  });

  const translations = {
    EN:{home:"Overview",news:"Public News",multimedia:"Multimedia",intelligence:"Professional Intelligence",newsroom:"Newsroom",search:"Search",language:"Language",theme:"Theme",ready:"FRAMEWORK READY",empty:"NO CONTENT CONNECTED",emptyTitle:"Workspace ready",emptyText:"This section is an empty framework container. Content, feeds and services have not been connected.",openWindow:"Open in window",save:"Save",saved:"Saved",public:"PUBLIC MEDIA",control:"CONTROL DESK"},
    RU:{home:"Обзор",news:"Публичные новости",multimedia:"Мультимедиа",intelligence:"Профессиональная аналитика",newsroom:"Редакция",search:"Поиск",language:"Язык",theme:"Тема",ready:"ОБОЛОЧКА ГОТОВА",empty:"КОНТЕНТ НЕ ПОДКЛЮЧЁН",emptyTitle:"Рабочая область готова",emptyText:"Это пустой контейнер framework. Контент, ленты и сервисы пока не подключены.",openWindow:"Открыть в окне",save:"Сохранить",saved:"Сохранено",public:"ПУБЛИЧНОЕ МЕДИА",control:"ПАНЕЛЬ УПРАВЛЕНИЯ"},
    SR:{home:"Pregled",news:"Javne vesti",multimedia:"Multimedija",intelligence:"Profesionalna analitika",newsroom:"Redakcija",search:"Pretraga",language:"Jezik",theme:"Tema",ready:"OKVIR JE SPREMAN",empty:"SADRŽAJ NIJE POVEZAN",emptyTitle:"Radni prostor je spreman",emptyText:"Ovo je prazan okvir. Sadržaj, izvori i servisi još nisu povezani.",openWindow:"Otvori u prozoru",save:"Sačuvaj",saved:"Sačuvano",public:"JAVNI MEDIJI",control:"KONTROLNI PANEL"},
    UK:{home:"Огляд",news:"Публічні новини",multimedia:"Мультимедіа",intelligence:"Професійна аналітика",newsroom:"Редакція",search:"Пошук",language:"Мова",theme:"Тема",ready:"ОБОЛОНКА ГОТОВА",empty:"КОНТЕНТ НЕ ПІДКЛЮЧЕНО",emptyTitle:"Робочий простір готовий",emptyText:"Це порожній контейнер framework. Контент, стрічки та сервіси ще не підключені.",openWindow:"Відкрити у вікні",save:"Зберегти",saved:"Збережено",public:"ПУБЛІЧНЕ МЕДІА",control:"ПАНЕЛЬ КЕРУВАННЯ"},
    DE:{home:"Übersicht",news:"Öffentliche Nachrichten",multimedia:"Multimedia",intelligence:"Professionelle Analyse",newsroom:"Redaktion",search:"Suche",language:"Sprache",theme:"Design",ready:"FRAMEWORK BEREIT",empty:"KEINE INHALTE VERBUNDEN",emptyTitle:"Arbeitsbereich bereit",emptyText:"Dies ist ein leerer Framework-Bereich. Inhalte, Feeds und Dienste sind noch nicht verbunden.",openWindow:"Im Fenster öffnen",save:"Speichern",saved:"Gespeichert",public:"ÖFFENTLICHE MEDIEN",control:"KONTROLLZENTRUM"},
    FR:{home:"Aperçu",news:"Actualités publiques",multimedia:"Multimédia",intelligence:"Veille professionnelle",newsroom:"Rédaction",search:"Recherche",language:"Langue",theme:"Thème",ready:"CADRE PRÊT",empty:"AUCUN CONTENU CONNECTÉ",emptyTitle:"Espace prêt",emptyText:"Cet espace est un conteneur vide. Les contenus, flux et services ne sont pas connectés.",openWindow:"Ouvrir dans une fenêtre",save:"Enregistrer",saved:"Enregistré",public:"MÉDIAS PUBLICS",control:"BUREAU DE CONTRÔLE"},
    ES:{home:"Resumen",news:"Noticias públicas",multimedia:"Multimedia",intelligence:"Inteligencia profesional",newsroom:"Redacción",search:"Buscar",language:"Idioma",theme:"Tema",ready:"MARCO LISTO",empty:"SIN CONTENIDO CONECTADO",emptyTitle:"Espacio listo",emptyText:"Este es un contenedor vacío. El contenido, los canales y los servicios aún no están conectados.",openWindow:"Abrir en ventana",save:"Guardar",saved:"Guardado",public:"MEDIOS PÚBLICOS",control:"CENTRO DE CONTROL"}
  };

  let locale = storage.get("locale","EN");
  let currentRoute = "home";
  let windowSequence = 0;
  let topZ = 10;
  let currentView = "grid";
  let workspaces = storage.get("workspaces",[{id:"default",name:"WORKSPACE 01",windows:[]}]);
  let activeWorkspace = storage.get("activeWorkspace","default");
  let bookmarks = storage.get("bookmarks",[]);
  let recent = storage.get("recent",[]);
  let openWindows = [];
  let searchFilter = "";

  const t = key => (translations[locale] && translations[locale][key]) || translations.EN[key] || key;
  const toast = message => {
    const el=document.createElement("div");el.className="toast";el.textContent=message;$("#toast-stack").append(el);
    window.setTimeout(()=>el.remove(),2600);
  };
  const route = id => { location.hash = id; };
  const closeNavigation = () => { document.body.classList.remove("nav-open"); $("#mobile-menu").setAttribute("aria-expanded","false"); $("#mobile-menu").setAttribute("aria-label","Open navigation"); $("#nav-scrim").hidden=true; };
  const pageFor = id => routeMap.get(id) || routeMap.get("home");

  async function refreshMediaFeed(){
    const ticker=$("#ticker-copy");
    if(!ticker)return;
    try{
      const response=await fetch("https://trampillera-media-feedbridge.onrender.com/api/articles",{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000)});
      if(!response.ok)throw new Error("HTTP "+response.status);
      const payload=await response.json();
      const items=Array.isArray(payload.items)?payload.items:[];
      if(!items.length){ticker.textContent="TRAMPILLERA MEDIA · FEED ONLINE · NO CURRENT HEADLINES RETURNED";ticker.dataset.feedState="online-empty";return;}
      ticker.textContent=items.slice(0,16).map(item=>String(item.source||"Publisher")+" — "+String(item.title||"").replace(/\\s+/g," ").trim()).filter(Boolean).join("   ·   ")+"   ·   UNVERIFIED UNTIL EDITORIAL REVIEW";
      ticker.dataset.feedState="live";
    }catch(error){
      ticker.textContent="TRAMPILLERA MEDIA · FEED CONNECTION UNAVAILABLE · NO SIMULATED NEWS";
      ticker.dataset.feedState="offline";
    }
  }

  function renderSidebar(){
    const host=$("#vertical-nav");host.innerHTML="";
    groups.forEach(group=>{
      const button=document.createElement("button");button.className="nav-item";button.dataset.route=group.id;
      button.innerHTML='<span class="nav-icon"></span><span></span><kbd></kbd>';
      $(".nav-icon",button).textContent=group.icon;$("span:nth-child(2)",button).textContent=group.title;$("kbd",button).textContent=String(groups.indexOf(group)+6).padStart(2,"0");
      host.append(button);
    });
    $$("#vertical-nav [data-route]").forEach(btn=>btn.addEventListener("click",()=>route(btn.dataset.route)));
  }

  function renderDomains(){
    const host=$("#domain-grid");host.innerHTML="";
    groups.forEach(group=>{
      const card=document.createElement("button");card.className="domain-card";card.dataset.route=group.id;
      card.innerHTML='<span class="domain-icon"></span><span><b></b><small></small><em></em></span>';
      $(".domain-icon",card).textContent=group.icon;$("b",card).textContent=group.title;$("small",card).textContent=group.summary;$("em",card).textContent=group.pages.length+" EMPTY DESTINATIONS";
      host.append(card);
    });
    host.addEventListener("click",event=>{const card=event.target.closest("[data-route]");if(card)route(card.dataset.route);});
  }

  function setActiveNav(id){
    $$(".nav-item").forEach(item=>item.classList.toggle("active",item.dataset.route===id || groups.some(group=>group.id===item.dataset.route&&routeMap.get(id)?.groupId===group.id)));
    $$(".top-links a").forEach(item=>item.classList.toggle("active",item.dataset.route===id));
  }

  function navigate(id, record=true){
    const page=pageFor(id);currentRoute=page.id;
    $("#home-view").hidden=page.id!=="home";$("#module-view").hidden=page.id==="home";
    $("#breadcrumb").innerHTML='<span>CINDERELLA</span><b>/</b><strong></strong>';$("strong",$("#breadcrumb")).textContent=(page.group||"PLATFORM").toUpperCase()+" / "+page.title.toUpperCase();
    $("#page-eyebrow").textContent="TRAMPILLERA MEDIA · "+(page.group||"UNIVERSAL FRAMEWORK").toUpperCase();
    $("#page-title").innerHTML=page.id==="home"?'A world of media.<br><em>One connected frame.</em>':page.title.replace(/&/g,"&amp;");
    $("#page-description").textContent=page.id==="home"?"A blank, modular environment for news, multimedia, professional intelligence and editorial workspaces.":page.summary||"A blank module within the TRAMPILLERA MEDIA framework.";
    $("#module-mark").textContent=page.icon||"TM";$("#module-code").textContent=(page.group||"PLATFORM").toUpperCase()+" / "+String(page.index??0+1).padStart(2,"0");$("#module-title").textContent=page.title;$("#module-summary").textContent=page.summary||"Empty framework destination.";
    $("#empty-workspace h3").textContent=t("emptyTitle");$("#empty-workspace p").textContent=t("emptyText");
    $("#open-page-window").textContent="↗ "+t("openWindow");$("#page-bookmark").textContent=bookmarks.includes(page.id)?"★ "+t("saved"):"☆ "+t("save");
    renderShortcuts(page);setActiveNav(page.id);
    if(record){recent=[page.id,...recent.filter(x=>x!==page.id)].slice(0,8);storage.set("recent",recent);renderRecent();}
    closeNavigation();
    window.scrollTo({top:0,behavior:"smooth"});
  }

  function renderShortcuts(page){
    const host=$("#module-shortcuts");host.innerHTML="";
    const group=groups.find(item=>item.id===page.id);
    const shortcuts=group?group.pages.map(name=>({title:name,description:"Empty section template · "+group.title,route:name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")})):[
      {title:"Open floating window",description:"Keep this section available above your workspace.",action:"open-window"},
      {title:"Open media player",description:"Launch an independent player window.",action:"open-player"},
      {title:"Open gallery viewer",description:"Open the media gallery container.",action:"open-gallery"}
    ];
    shortcuts.forEach(item=>{
      const b=document.createElement("button");b.className="shortcut-card";b.innerHTML="<b></b><small></small>";
      $("b",b).textContent=item.title;$("small",b).textContent=item.description;
      if(item.route)b.addEventListener("click",()=>route(item.route));else if(item.action)b.dataset.action=item.action;
      host.append(b);
    });
  }

  function renderRecent(){
    const host=$("#recent-list");host.innerHTML="";
    if(!recent.length){host.innerHTML='<span class="rail-empty">Your navigation history will appear here.</span>';return;}
    recent.slice(0,5).forEach(id=>{const page=pageFor(id);const row=document.createElement("div");row.className="recent-item";row.innerHTML="<span></span><button></button>";$("span",row).textContent=page.icon||"·";$("button",row).textContent=page.title;$("button",row).addEventListener("click",()=>route(id));host.append(row);});
  }

  function updateLanguage(){
    document.documentElement.lang=locale.toLowerCase();
    $$("[data-i18n]").forEach(el=>el.textContent=t(el.dataset.i18n));
    $("#ticker-copy").textContent=locale==="RU"?"ПУСТАЯ ОБОЛОЧКА · КОНТЕНТ НЕ ПОДКЛЮЧЁН · ОСНОВА СИСТЕМЫ":"EMPTY FRAMEWORK · CONTENT NOT CONNECTED · SYSTEM FOUNDATION";
    $("#theme-toggle").title=t("theme");$("#language-open").title=t("language");$("#search-open").title=t("search");
    navigate(currentRoute,false);
    refreshMediaFeed();
  }

  function setTheme(theme){
    const next=theme==="system"?(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):theme;
    document.documentElement.dataset.theme=next;storage.set("theme",theme);
    $("#theme-toggle").textContent=next==="dark"?"☼":"☾";
    $("#theme-toggle").title="Theme: "+theme;
  }

  function openDialog(title,html){
    $("#dialog-title").textContent=title;$("#dialog-body").innerHTML=html;$("#overlay").hidden=false;
    $("#dialog-close").focus();
  }
  function closeDialog(){$("#overlay").hidden=true;}
  function openLanguage(){
    const langs=[["EN","English"],["RU","Русский"],["SR","Srpski"],["UK","Українська"],["DE","Deutsch"],["FR","Français"],["ES","Español"]];
    openDialog("Language & Translation Desk",'<p class="dialog-note">Choose the interface language. These local interface translations are included in this framework. Automatic translation of future articles is not connected.</p><label class="field-label" for="locale-select">INTERFACE LANGUAGE</label><select id="locale-select">'+langs.map(([code,name])=>'<option value="'+code+'" '+(locale===code?"selected":"")+'>'+name+'</option>').join("")+'</select><label class="field-label" for="translation-mode">CONTENT TRANSLATION MODE</label><select id="translation-mode"><option>Original content</option><option disabled>Translated content — provider not connected</option><option disabled>Side-by-side — provider not connected</option></select><div class="dialog-row"><button class="accent-button" id="apply-locale">Apply language</button></div>');
    $("#apply-locale").addEventListener("click",()=>{locale=$("#locale-select").value;storage.set("locale",locale);updateLanguage();closeDialog();toast("Interface language: "+locale);});
  }

  function openSearch(){
    openDialog("Global Search",'<p class="dialog-note">Search the page and module registry. Editorial content search becomes available when a content index is connected.</p><label class="field-label" for="global-search-input">SEARCH FRAMEWORK MODULES</label><input id="global-search-input" type="search" placeholder="Search sections, pages and tools…"><div class="dialog-list" id="search-results" style="margin-top:12px"></div>');
    const input=$("#global-search-input");const results=$("#search-results");
    const run=()=>{const q=input.value.trim().toLowerCase();const all=[...specialPages,...Array.from(routeMap.values()).filter(p=>p.groupId)];const unique=[...new Map(all.map(p=>[p.id,p])).values()];const found=unique.filter(p=>!q||p.title.toLowerCase().includes(q)||(p.summary||"").toLowerCase().includes(q)).slice(0,18);results.innerHTML="";found.forEach(p=>{const b=document.createElement("button");b.innerHTML="<span></span><b>↗</b>";$("span",b).textContent=p.title+" · "+(p.group||"Platform");b.addEventListener("click",()=>{closeDialog();route(p.id);});results.append(b);});if(!found.length)results.textContent="No matching modules.";};
    input.addEventListener("input",run);run();input.focus();
  }

  function openWorkspaces(){
    openDialog("Workspace Manager",'<p class="dialog-note">Workspaces keep their own window layout in this browser. This is local workspace state, not a multi-user collaboration service.</p><div class="dialog-list" id="workspace-list"></div><label class="field-label" for="workspace-name">CREATE WORKSPACE</label><input id="workspace-name" maxlength="32" placeholder="New workspace name"><div class="dialog-row"><button class="accent-button" id="workspace-create">Create workspace</button></div>');
    const render=()=>{const host=$("#workspace-list");host.innerHTML="";workspaces.forEach(w=>{const b=document.createElement("button");b.innerHTML="<span></span><b></b>";$("span",b).textContent=w.name;$("b",b).textContent=w.id===activeWorkspace?"ACTIVE":"OPEN";b.addEventListener("click",()=>{saveWorkspace();activeWorkspace=w.id;storage.set("activeWorkspace",activeWorkspace);restoreWorkspace();$("#workspace-label").textContent=w.name;closeDialog();toast("Workspace switched");});host.append(b);});};
    $("#workspace-create").addEventListener("click",()=>{const name=$("#workspace-name").value.trim();if(!name)return toast("Enter a workspace name");const w={id:"ws-"+Date.now(),name:name.toUpperCase().slice(0,32),windows:[]};workspaces.push(w);storage.set("workspaces",workspaces);render();$("#workspace-name").value="";});
    render();
  }

  function windowContent(type,title){
    if(type==="notes")return '<p class="dialog-note">Notes are stored only in this browser.</p><textarea id="notes-area" placeholder="Workspace notes…"></textarea><div class="dialog-row"><button class="accent-button" id="notes-save">Save notes</button></div>';
    if(type==="player")return '<div class="window-media-placeholder">NO MEDIA SOURCE LOADED</div><p>A media player shell is ready. No stream or media source is configured.</p><label class="field-label">MEDIA SOURCE URL (OPTIONAL)</label><input id="player-source" placeholder="https://…"><div class="dialog-row"><button class="tool-button" id="player-load">Load local player source</button></div><video id="player-video" controls playsinline hidden></video><audio id="player-audio" controls hidden></audio>';
    if(type==="gallery")return '<div class="window-media-placeholder">EMPTY MEDIA COLLECTION</div><p>Gallery viewer · grid, slideshow and full-screen modes are reserved for connected media assets.</p><div class="dialog-row"><button class="tool-button" id="gallery-grid">Grid view</button><button class="tool-button" id="gallery-slide">Slideshow mode</button></div>';
    if(type==="translation")return '<p>Interface language and content translation controls.</p><label class="field-label">INTERFACE LANGUAGE</label><select id="window-locale"><option>EN</option><option>RU</option><option>SR</option><option>UK</option><option>DE</option><option>FR</option><option>ES</option></select><p class="dialog-note">Machine translation provider not connected.</p>';
    return '<div class="window-placeholder"><div><b>'+escapeHtml(title)+'</b><span>EMPTY FRAMEWORK WINDOW</span><p>Module container opened successfully. No content or external service is connected.</p></div></div>';
  }

  function escapeHtml(value){return String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}

  function createWindow(type,title,routeId){
    const id="tmw-"+(++windowSequence);const win={id,type,title,routeId:routeId||currentRoute,minimized:false,maximized:false,x:30+(openWindows.length%5)*27,y:28+(openWindows.length%5)*24,w:470,h:320,z:++topZ};
    openWindows.push(win);renderWindow(win);updateWindowRail();saveWorkspace();
    return win;
  }

  function renderWindow(win){
    const el=document.createElement("section");el.className="float-window active";el.dataset.window=win.id;el.style.left=win.x+"px";el.style.top=win.y+"px";el.style.width=win.w+"px";el.style.height=win.h+"px";el.style.zIndex=win.z;
    el.innerHTML='<div class="window-head"><strong></strong><small>LOCAL WINDOW</small><div class="window-controls"><button data-win="min" title="Minimize">−</button><button data-win="max" title="Maximize">□</button><button class="close" data-win="close" title="Close">×</button></div></div><div class="window-body"></div>';
    $(".window-head strong",el).textContent=win.title;$(".window-body",el).innerHTML=windowContent(win.type,win.title);
    $("#window-layer").append(el);activateWindow(win.id);bindWindow(el,win);bindWindowContent(el,win);
  }

  function activateWindow(id){
    const win=openWindows.find(w=>w.id===id);if(!win)return;win.z=++topZ;
    $$(".float-window").forEach(el=>el.classList.toggle("active",el.dataset.window===id));
    const el=$('[data-window="'+id+'"]');if(el)el.style.zIndex=win.z;
  }

  function bindWindow(el,win){
    el.addEventListener("pointerdown",()=>activateWindow(win.id));
    el.addEventListener("pointerup",()=>{const rect=el.getBoundingClientRect();win.w=rect.width;win.h=rect.height;saveWorkspace();});
    $(".window-controls",el).addEventListener("click",event=>{
      const action=event.target.closest("button")?.dataset.win;if(!action)return;
      if(action==="close"){closeWindow(win.id);return;}
      if(action==="min"){win.minimized=true;el.remove();renderDock();updateWindowRail();saveWorkspace();return;}
      if(action==="max"){win.maximized=!win.maximized;el.style.left=win.maximized?"0":win.x+"px";el.style.top=win.maximized?"0":win.y+"px";el.style.width=win.maximized?"100%":win.w+"px";el.style.height=win.maximized?"100%":win.h+"px";return;}
    });
    const head=$(".window-head",el);let start=null;
    head.addEventListener("pointerdown",event=>{
      if(event.target.closest("button")||win.maximized)return;activateWindow(win.id);
      const rect=el.getBoundingClientRect();start={x:event.clientX,y:event.clientY,left:rect.left,top:rect.top};
      head.setPointerCapture(event.pointerId);
    });
    head.addEventListener("pointermove",event=>{
      if(!start)return;const left=Math.max(0,Math.min(innerWidth-el.offsetWidth,start.left+event.clientX-start.x));const top=Math.max(65,Math.min(innerHeight-110,start.top+event.clientY-start.y));
      el.style.left=left+"px";el.style.top=top+"px";win.x=left;win.y=top;
    });
    head.addEventListener("pointerup",()=>{start=null;saveWorkspace();});
    head.addEventListener("pointercancel",()=>{start=null;});
  }

  function bindWindowContent(el,win){
    if(win.type==="notes"){
      $("#notes-area",el).value=storage.get("notes","");
      $("#notes-save",el).addEventListener("click",()=>{storage.set("notes",$("#notes-area",el).value);toast("Notes saved in this browser");});
    }
    if(win.type==="player"){
      $("#player-load",el).addEventListener("click",()=>{
        const url=$("#player-source",el).value.trim();if(!url)return toast("Enter a media URL first");
        let parsed;try{parsed=new URL(url);}catch(_){return toast("Invalid URL");}
        if(!["http:","https:"].includes(parsed.protocol))return toast("Only HTTP and HTTPS sources are allowed");
        const video=$("#player-video",el),audio=$("#player-audio",el);
        if(/\.(mp3|ogg|wav|m4a)(\?.*)?$/i.test(parsed.pathname)){audio.src=url;audio.hidden=false;video.hidden=true;}
        else{video.src=url;video.hidden=false;audio.hidden=true;}
        $(".window-media-placeholder",el)?.remove();toast("Source assigned to player; playback depends on provider access");
      });
    }
    if(win.type==="gallery"){
      $("#gallery-grid",el).addEventListener("click",()=>{$(".window-media-placeholder",el).textContent="GRID VIEW · EMPTY COLLECTION";toast("Gallery grid view selected");});
      $("#gallery-slide",el).addEventListener("click",()=>{$(".window-media-placeholder",el).textContent="SLIDESHOW MODE · NO ASSETS";toast("Slideshow viewer is ready for media assets");});
    }
    if(win.type==="translation"){
      $("#window-locale",el).value=locale;
      $("#window-locale",el).addEventListener("change",event=>{locale=event.target.value;storage.set("locale",locale);updateLanguage();toast("Interface language: "+locale);});
    }
  }

  function closeWindow(id){
    openWindows=openWindows.filter(w=>w.id!==id);$('[data-window="'+id+'"]')?.remove();renderDock();updateWindowRail();saveWorkspace();
  }
  function renderDock(){
    const host=$("#window-dock");host.innerHTML="";const minimized=openWindows.filter(w=>w.minimized);host.hidden=!minimized.length;
    minimized.forEach(win=>{const b=document.createElement("button");b.className="dock-item";b.textContent="▣ "+win.title;b.addEventListener("click",()=>{win.minimized=false;renderWindow(win);renderDock();updateWindowRail();});host.append(b);});
  }
  function updateWindowRail(){
    $("#window-count").textContent=String(openWindows.length);const host=$("#active-windows");host.innerHTML="";
    if(!openWindows.length){host.innerHTML='<p class="rail-empty">No floating windows open.</p>';return;}
    openWindows.forEach(win=>{const row=document.createElement("div");row.className="active-window-item";row.innerHTML="<span>▣</span><span></span><button aria-label='Close window'>×</button>";$("span:nth-child(2)",row).textContent=win.title;$("button",row).addEventListener("click",()=>closeWindow(win.id));$("span:nth-child(2)",row).addEventListener("click",()=>{if(win.minimized){win.minimized=false;renderWindow(win);renderDock();}else activateWindow(win.id);});host.append(row);});
  }

  function saveWorkspace(){
    const w=workspaces.find(x=>x.id===activeWorkspace);if(!w)return;
    w.windows=openWindows.map(({id,type,title,routeId,x,y,w:width,h,z,minimized})=>({id,type,title,routeId,x,y,w:width,h,z,minimized}));
    storage.set("workspaces",workspaces);
  }
  function restoreWorkspace(){
    const w=workspaces.find(x=>x.id===activeWorkspace);openWindows=[];$("#window-layer").innerHTML="";
    (w?.windows||[]).forEach(saved=>{const win={...saved,id:"tmw-"+(++windowSequence),minimized:false};openWindows.push(win);if(!saved.minimized)renderWindow(win);else win.minimized=true;});
    renderDock();updateWindowRail();$("#workspace-label").textContent=w?.name||"WORKSPACE 01";
  }

  function openBookmarks(){
    openDialog("Saved Sections",'<p class="dialog-note">Bookmarks are saved in this browser.</p><div class="dialog-list" id="bookmark-list"></div>');
    const host=$("#bookmark-list");if(!bookmarks.length){host.textContent="No saved sections yet.";return;}
    bookmarks.forEach(id=>{const page=pageFor(id);const b=document.createElement("button");b.innerHTML="<span></span><b>↗</b>";$("span",b).textContent=page.title;b.addEventListener("click",()=>{closeDialog();route(id);});host.append(b);});
  }

  function openHelp(){
    openDialog("Help & Keyboard Shortcuts",'<div class="dialog-grid"><div class="dialog-option"><b>⌘ / Ctrl + K</b><small>Open global search</small></div><div class="dialog-option"><b>Esc</b><small>Close dialog</small></div><div class="dialog-option"><b>Alt + 1</b><small>Go to overview</small></div><div class="dialog-option"><b>Alt + 2</b><small>Go to public news</small></div><div class="dialog-option"><b>Alt + 3</b><small>Go to multimedia</small></div><div class="dialog-option"><b>Alt + 4</b><small>Go to intelligence</small></div><div class="dialog-option"><b>Double click window title</b><small>Window can be activated; use controls to maximize</small></div><div class="dialog-option"><b>Drag window title</b><small>Move a floating window</small></div></div><p class="dialog-note" style="margin-top:15px">This is an interface framework. It does not provide real-time news, account collaboration, content translation, live streams, editorial publishing or connected analytics yet.</p>');
  }

  function openSettings(){
    openDialog("Preferences",'<label class="field-label">COLOR THEME</label><select id="pref-theme"><option value="dark">Night / Dark</option><option value="light">Day / Light</option><option value="system">Follow system</option></select><label class="field-label">INTERFACE LANGUAGE</label><select id="pref-locale"><option>EN</option><option>RU</option><option>SR</option><option>UK</option><option>DE</option><option>FR</option><option>ES</option></select><label class="field-label">RIGHT SIDEBAR</label><div class="dialog-row"><button class="tool-button" id="pref-rail">Toggle control desk</button></div><p class="dialog-note">Preferences are stored locally in this browser.</p>');
    $("#pref-theme").value=storage.get("theme","dark");$("#pref-locale").value=locale;
    $("#pref-theme").addEventListener("change",e=>setTheme(e.target.value));
    $("#pref-locale").addEventListener("change",e=>{locale=e.target.value;storage.set("locale",locale);updateLanguage();});
    $("#pref-rail").addEventListener("click",()=>document.body.classList.toggle("rail-collapsed"));
  }

  function dispatchAction(action){
    if(action==="open-search")return openSearch();
    if(action==="open-language"||action==="open-translation")return openLanguage();
    if(action==="open-workspaces")return openWorkspaces();
    if(action==="open-windows"){
      openDialog("Window Manager",'<p class="dialog-note">Open windows, minimize or restore them, drag their title bars and use the close or maximize controls. Each workspace stores its layout locally.</p><div class="dialog-list" id="window-manager-list"></div>');
      const host=$("#window-manager-list");
      if(!openWindows.length){host.textContent="No windows are currently open.";}
      openWindows.forEach(win=>{
        const row=document.createElement("button");row.innerHTML="<span></span><b></b>";
        $("span",row).textContent=win.title;
        $("b",row).textContent=win.minimized?"RESTORE":"FOCUS";
        row.addEventListener("click",()=>{if(win.minimized){win.minimized=false;renderWindow(win);renderDock();}else activateWindow(win.id);closeDialog();});
        host.append(row);
      });
      return;
    }
    if(action==="open-bookmarks")return openBookmarks();
    if(action==="open-help")return openHelp();
    if(action==="open-settings")return openSettings();
    if(action==="open-player")return createWindow("player","Media Player");
    if(action==="open-gallery")return createWindow("gallery","Gallery Viewer");
    if(action==="open-notes")return createWindow("notes","Workspace Notes");
    if(action==="open-filter")return openDialog("Module Filters",'<p class="dialog-note">Filter controls are prepared for future content feeds. There are no live articles to filter yet.</p><label class="field-label">CONTENT TYPE</label><select><option>All formats</option><option>Articles</option><option>Video</option><option>Audio</option><option>Photo reports</option></select><label class="field-label">DATE RANGE</label><select><option>Any time</option><option>Today</option><option>This week</option><option>This month</option></select>');
    if(action==="open-window")return createWindow("module",pageFor(currentRoute).title,currentRoute);
  }

  document.addEventListener("click",event=>{
    const routeButton=event.target.closest("[data-route]");if(routeButton){event.preventDefault();route(routeButton.dataset.route);return;}
    const actionButton=event.target.closest("[data-action]");if(actionButton){event.preventDefault();dispatchAction(actionButton.dataset.action);return;}
  });
  $("#mobile-menu").addEventListener("click",()=>{const open=!document.body.classList.contains("nav-open");document.body.classList.toggle("nav-open",open);$("#mobile-menu").setAttribute("aria-expanded",String(open));$("#mobile-menu").setAttribute("aria-label",open?"Close navigation":"Open navigation");$("#nav-scrim").hidden=!open;});
  $("#nav-scrim").addEventListener("click",closeNavigation);
  $("#sidebar").addEventListener("click",event=>{if(event.target.closest("[data-route],[data-action]"))closeNavigation();});
  $("#theme-toggle").addEventListener("click",()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
  $("#language-open").addEventListener("click",openLanguage);$("#search-open").addEventListener("click",openSearch);
  $("#workspace-open").addEventListener("click",openWorkspaces);
  $("#rail-collapse").addEventListener("click",()=>document.body.classList.toggle("rail-collapsed"));
  $("#open-page-window").addEventListener("click",()=>dispatchAction("open-window"));
  $("#page-bookmark").addEventListener("click",()=>{if(bookmarks.includes(currentRoute))bookmarks=bookmarks.filter(x=>x!==currentRoute);else bookmarks.push(currentRoute);storage.set("bookmarks",bookmarks);navigate(currentRoute,false);toast(bookmarks.includes(currentRoute)?"Section saved":"Bookmark removed");});
  $("#dialog-close").addEventListener("click",closeDialog);$("#overlay").addEventListener("click",e=>{if(e.target===$("#overlay"))closeDialog();});
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"){closeDialog();closeNavigation();}
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){event.preventDefault();openSearch();}
    if(event.altKey&&["1","2","3","4"].includes(event.key)){event.preventDefault();route(({1:"home",2:"news",3:"multimedia",4:"intelligence"})[event.key]);}
  });
  $$(".view-tab").forEach(btn=>btn.addEventListener("click",()=>{$$(".view-tab").forEach(x=>x.classList.toggle("active",x===btn));currentView=btn.dataset.view;$("#module-shortcuts").style.gridTemplateColumns=currentView==="list"?"1fr":"";}));

  renderSidebar();renderDomains();
  setTheme(storage.get("theme","dark"));
  if(!workspaces.length)workspaces=[{id:"default",name:"WORKSPACE 01",windows:[]}];
  if(!workspaces.some(w=>w.id===activeWorkspace))activeWorkspace=workspaces[0].id;
  restoreWorkspace();updateLanguage();renderRecent();
  window.addEventListener("hashchange",()=>navigate(location.hash.slice(1)||"home"));
  navigate(location.hash.slice(1)||"home");
  window.TrampilleraMediaFrame={version:"1.0.0",routes:routeMap,groups,openWindow:createWindow,navigate:route};
  document.documentElement.dataset.mediaFrame="ready";
})();