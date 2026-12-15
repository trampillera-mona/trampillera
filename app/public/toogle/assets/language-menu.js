/* TOOGLE standalone language selector + homepage translation engine */
(() => {
  const homeTranslations = {"ES":["Buscar. Descubrir. Explorar.","Buscar en la web, el conocimiento y mucho más…","Buscar TOOGLE","Voy a tener suerte ↗","Búsqueda inteligente","Últimas noticias y eventos","Investigación y descubrimiento","Empresas y mercados","Mapas y geografía","Fuentes verificadas","Información fiable","Resultados rápidos","Multilingüe","Análisis avanzado","Con pruebas","Iniciar sesión","Acerca de","Privacidad","Términos","Ayuda","12 idiomas"],"FR":["Rechercher. Découvrir. Explorer.","Rechercher sur le Web, dans les connaissances et plus encore…","Rechercher TOOGLE","J’ai de la chance ↗","Recherche intelligente","Dernières nouvelles et événements","Recherche et découverte","Entreprises et marchés","Cartes et géographie","Sources vérifiées","Informations fiables","Résultats rapides","Multilingue","Analyses avancées","Avec preuves","Connexion","À propos","Confidentialité","Conditions","Aide","12 langues"],"DE":["Suchen. Entdecken. Erkunden.","Das Web, Wissen und mehr durchsuchen…","TOOGLE durchsuchen","Auf gut Glück ↗","Intelligente Suche","Aktuelle Nachrichten und Ereignisse","Forschung und Entdeckung","Unternehmen und Märkte","Karten und Geografie","Verifizierte Quellen","Vertrauenswürdige Informationen","Schnelle Ergebnisse","Mehrsprachig","Erweiterte Analysen","Mit Belegen","Anmelden","Über uns","Datenschutz","Bedingungen","Hilfe","12 Sprachen"],"IT":["Cerca. Scopri. Esplora.","Cerca sul web, nella conoscenza e altro…","Cerca TOOGLE","Mi sento fortunato ↗","Ricerca intelligente","Ultime notizie ed eventi","Ricerca e scoperta","Aziende e mercati","Mappe e geografia","Fonti verificate","Informazioni affidabili","Risultati rapidi","Multilingue","Analisi avanzate","Con prove","Accedi","Informazioni","Privacy","Termini","Aiuto","12 lingue"],"PT":["Pesquisar. Descobrir. Explorar.","Pesquise na web, no conhecimento e muito mais…","Pesquisar TOOGLE","Estou com sorte ↗","Pesquisa inteligente","Últimas notícias e eventos","Pesquisa e descoberta","Empresas e mercados","Mapas e geografia","Fontes verificadas","Informações confiáveis","Resultados rápidos","Multilíngue","Análise avançada","Com evidências","Entrar","Sobre","Privacidade","Termos","Ajuda","12 idiomas"],"PL":["Szukaj. Odkrywaj. Eksploruj.","Szukaj w sieci, zasobach wiedzy i nie tylko…","Szukaj w TOOGLE","Szczęśliwy traf ↗","Inteligentne wyszukiwanie","Najnowsze wiadomości i wydarzenia","Badania i odkrycia","Firmy i rynki","Mapy i geografia","Zweryfikowane źródła","Zaufane informacje","Szybkie wyniki","Wielojęzyczność","Zaawansowana analityka","Z dowodami","Zaloguj się","O nas","Prywatność","Warunki","Pomoc","12 języków"],"NL":["Zoeken. Ontdekken. Verkennen.","Zoek op het web, in kennis en meer…","Zoek TOOGLE","Ik waag een gok ↗","Intelligent zoeken","Laatste nieuws en gebeurtenissen","Onderzoek en ontdekking","Bedrijven en markten","Kaarten en geografie","Geverifieerde bronnen","Betrouwbare informatie","Snelle resultaten","Meertalig","Geavanceerde analyse","Met bewijs","Inloggen","Over","Privacy","Voorwaarden","Help","12 talen"],"RU":["Искать. Открывать. Исследовать.","Поиск в интернете, знаниях и других источниках…","Искать в TOOGLE","Мне повезёт ↗","Интеллектуальный поиск","Последние новости и события","Исследования и открытия","Компании и рынки","Карты и география","Проверенные источники","Достоверная информация","Быстрые результаты","Многоязычность","Расширенная аналитика","С подтверждениями","Войти","О проекте","Конфиденциальность","Условия","Помощь","12 языков"],"ZH":["搜索。发现。探索。","搜索网络、知识及更多内容…","搜索 TOOGLE","手气不错 ↗","智能搜索","最新新闻与事件","研究与发现","企业与市场","地图与地理","已核验来源","可信信息","快速结果","多语言","高级分析","附有证据","登录","关于","隐私","条款","帮助","12 种语言"],"JA":["検索。発見。探求。","ウェブ、知識などを検索…","TOOGLEを検索","I'm Feeling Lucky ↗","インテリジェント検索","最新ニュースと出来事","研究と発見","企業と市場","地図と地理","検証済み情報源","信頼できる情報","高速な検索結果","多言語対応","高度な分析","根拠付き","ログイン","概要","プライバシー","利用規約","ヘルプ","12言語"],"AR":["ابحث. اكتشف. استكشف.","ابحث في الويب والمعرفة والمزيد…","ابحث في TOOGLE","أنا محظوظ ↗","بحث ذكي","آخر الأخبار والأحداث","البحث والاكتشاف","الشركات والأسواق","الخرائط والجغرافيا","مصادر موثقة","معلومات موثوقة","نتائج سريعة","متعدد اللغات","تحليلات متقدمة","مدعوم بالأدلة","تسجيل الدخول","حول","الخصوصية","الشروط","المساعدة","12 لغة"],"EN":["Search. Discover. Explore.","Search the web, knowledge and more...","Search TOOGLE","I’m Feeling Lucky ↗","Intelligent Search","Latest News & Events","Research & Discovery","Companies & Markets","Maps & Geography","Verified Sources","Trusted Information","Fast Results","Multilingual","Advanced Analytics","With Evidence","Sign In","About","Privacy","Terms","Help","12 Languages"]};
  const localeMap = {EN:'en',ES:'es',FR:'fr',DE:'de',IT:'it',PT:'pt',PL:'pl',NL:'nl',RU:'ru',ZH:'zh',JA:'ja',AR:'ar'};
  const applyLanguage = (code) => {
    const values = homeTranslations[code] || homeTranslations.EN;
    const put = (selector, value) => { const el=document.querySelector(selector); if(el) el.textContent=value; };
    const current=document.getElementById('currentLangCode');
    if(current) current.textContent=code;
    document.documentElement.lang=localeMap[code] || 'en';
    document.documentElement.dir=code==='AR'?'rtl':'ltr';
    document.body.dir=code==='AR'?'rtl':'ltr';
    put('#heroTagline',values[0]);
    const search=document.getElementById('searchInput');
    if(search){search.placeholder=values[1];search.setAttribute('aria-label',values[1]);}
    const actions=document.querySelectorAll('.toogle-home-actions button');
    if(actions[0]) actions[0].textContent=values[2];
    if(actions[1]) actions[1].textContent=values[3];
    const cardMap=[['ai',4],['news',5],['science',6],['business',7],['maps',8]];
    cardMap.forEach(([id,index])=>{const card=document.querySelector('[data-card="'+id+'"]');const subtitle=card&&card.querySelector('.text-xs');if(subtitle)subtitle.textContent=values[index];});
    const trust=document.querySelectorAll('main section[aria-label]:not([aria-label="TOOGLE Functional Modules"]) .font-bold');
    if(trust[0])trust[0].textContent=values[9];
    if(trust[1])trust[1].textContent=values[11];
    if(trust[2])trust[2].textContent=values[12];
    if(trust[3])trust[3].textContent=values[13];
    const trustSmall=document.querySelectorAll('main section[aria-label]:not([aria-label="TOOGLE Functional Modules"]) .text-xs');
    if(trustSmall[0])trustSmall[0].textContent=values[10];
    if(trustSmall[1])trustSmall[1].textContent='Worldwide';
    if(trustSmall[2])trustSmall[2].textContent=values[20];
    if(trustSmall[3])trustSmall[3].textContent=values[14];
    put('#signInLabel',values[15]);
    const links=document.querySelectorAll('body > footer a:not([aria-label])');
    [16,17,18,19].forEach((index,i)=>{if(links[i])links[i].textContent=values[index];});
    try{localStorage.setItem('toogle-language',code);}catch(_){}
    document.dispatchEvent(new CustomEvent('toogle:language-changed',{detail:{code}}));
  };
  window.setLanguage=applyLanguage;
  const init=()=>{
    const button=document.getElementById('langButton');
    const menu=document.getElementById('langMenu');
    if(!button||!menu||button.dataset.languageMenuReady==='1')return;
    button.dataset.languageMenuReady='1';
    document.body.appendChild(menu);
    Object.assign(menu.style,{position:'fixed',display:'none',zIndex:'2147483000',width:'min(220px, calc(100vw - 24px))',maxHeight:'min(70vh, 420px)',overflowY:'auto',margin:'0',padding:'6px 0',borderRadius:'14px',background:'rgba(8,22,48,.98)',border:'1px solid rgba(34,211,238,.65)',boxShadow:'0 16px 48px rgba(0,0,0,.55)',backdropFilter:'blur(18px)'});
    menu.classList.remove('hidden');
    menu.innerHTML=[['EN','English'],['ES','Español'],['FR','Français'],['DE','Deutsch'],['IT','Italiano'],['PT','Português'],['PL','Polski'],['NL','Nederlands'],['RU','Русский'],['ZH','中文'],['JA','日本語'],['AR','العربية']].map(([code,name])=>'<button type="button" role="option" data-code="'+code+'" style="display:flex;width:100%;justify-content:space-between;align-items:center;padding:11px 15px;color:#f8fafc;background:transparent;border:0;text-align:left;font:600 14px Inter,sans-serif;cursor:pointer"><span>'+name+'</span><span style="color:#67e8f9;font-size:11px">'+code+'</span></button>').join('');
    let opened=false;
    const place=()=>{const r=button.getBoundingClientRect();const width=Math.min(220,window.innerWidth-24);menu.style.width=width+'px';menu.style.left=Math.max(12,Math.min(window.innerWidth-width-12,r.right-width))+'px';menu.style.top=Math.min(window.innerHeight-12,r.bottom+8)+'px';if(parseFloat(menu.style.top)+menu.offsetHeight>window.innerHeight-8)menu.style.top=Math.max(8,r.top-menu.offsetHeight-8)+'px';};
    const close=()=>{opened=false;menu.style.display='none';button.setAttribute('aria-expanded','false');const c=document.getElementById('langChevron');if(c)c.style.transform='';};
    button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();opened=!opened;if(opened){menu.classList.remove('hidden');menu.style.display='block';place();button.setAttribute('aria-expanded','true');const c=document.getElementById('langChevron');if(c)c.style.transform='rotate(180deg)';}else close();});
    menu.addEventListener('click',e=>{e.stopPropagation();const option=e.target.closest('[data-code]');if(!option)return;applyLanguage(option.dataset.code);close();});
    document.addEventListener('click',close);
    document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
    window.addEventListener('resize',()=>{if(opened)place();});
    window.addEventListener('scroll',()=>{if(opened)place();},true);
    let saved='EN';try{saved=localStorage.getItem('toogle-language')||'EN';}catch(_){}
    applyLanguage(homeTranslations[saved]?saved:'EN');
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();