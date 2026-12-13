/* LUXIMMO language core v1.0 — 12 explicit locales, local-only translations. */
(() => {
"use strict";
const KEY="luximmo.locale.v1";
const LOCALES=[["en","English"],["fr","Français"],["de","Deutsch"],["nl","Nederlands"],["lb","Lëtzebuergesch"],["ru","Русский"],["uk","Українська"],["sr","Српски"],["es","Español"],["it","Italiano"],["pt","Português"],["ar","العربية"]];
const I={
"Discover":["Découvrir","Entdecken","Ontdekken","Entdecken","Обзор","Огляд","Откриј","Descubrir","Scopri","Descobrir","اكتشف"],
"Properties":["Biens","Immobilien","Woningen","Immobilien","Недвижимость","Нерухомість","Некретнине","Propiedades","Immobili","Imóveis","العقارات"],
"Spatial Map":["Carte spatiale","Karte","Ruimtelijke kaart","Kaart","Карта","Карта","Мапа","Mapa espacial","Mappa","Mapa espacial","الخريطة المكانية"],
"Analytics":["Analytique","Analysen","Analyse","Analytik","Аналитика","Аналітика","Аналитика","Análisis","Analisi","Análise","التحليلات"],
"Content Parser":["Analyseur de contenu","Inhaltsanalyse","Inhoudsanalyse","Inhaltsanalyse","Обработка данных","Обробка даних","Обрада података","Analizador de contenido","Analisi contenuti","Analisador de conteúdo","محلل المحتوى"],
"Workspace":["Espace de travail","Arbeitsbereich","Werkruimte","Aarbechtsberäich","Рабочее пространство","Робочий простір","Радни простор","Espacio de trabajo","Area di lavoro","Área de trabalho","مساحة العمل"],
"Global Assets":["Actifs mondiaux","Globale Vermögenswerte","Wereldwijde activa","Global Verméigen","Глобальные активы","Глобальні активи","Глобална имовина","Activos globales","Asset globali","Ativos globais","الأصول العالمية"],
"Search":["Rechercher","Suchen","Zoeken","Sichen","Поиск","Пошук","Претрага","Buscar","Cerca","Pesquisar","بحث"],
"Investment tools":["Outils d’investissement","Investment-Tools","Investeringstools","Investitiounsinstrumenter","Инвестиционные инструменты","Інвестиційні інструменти","Инвестициони алати","Herramientas de inversión","Strumenti di investimento","Ferramentas de investimento","أدوات الاستثمار"],
"JARVISER Realtor":["JARVISER Agent immobilier","JARVISER Immobilienberater","JARVISER Makelaar","JARVISER Immobilienberoder","JARVISER — риелтор","JARVISER — рієлтор","JARVISER — агент за некретнине","JARVISER Agente inmobiliario","JARVISER Agente immobiliare","JARVISER Consultor imobiliário","JARVISER وكيل عقاري"],
"Home":["Accueil","Startseite","Home","Startsäit","Главная","Головна","Почетна","Inicio","Home","Início","الرئيسية"],
"Portal":["Portail","Portal","Portaal","Portal","Портал","Портал","Портал","Portal","Portale","Portal","البوابة"],
"Day / Night":["Jour / nuit","Tag / Nacht","Dag / nacht","Dag / Nuecht","День / ночь","День / ніч","Дан / ноћ","Día / noche","Giorno / notte","Dia / noite","نهار / ليل"],
"Night mode":["Mode nuit","Nachtmodus","Nachtmodus","Nuetsmodus","Ночной режим","Нічний режим","Ноћни режим","Modo nocturno","Modalità notte","Modo noturno","الوضع الليلي"],
"Day mode":["Mode jour","Tagesmodus","Dagmodus","Dagesmodus","Дневной режим","Денний режим","Дневни режим","Modo diurno","Modalità giorno","Modo diurno","الوضع النهاري"],
"Buy":["Acheter","Kaufen","Kopen","Kafen","Купить","Купити","Купи","Comprar","Acquista","Comprar","شراء"],
"Rent":["Louer","Mieten","Huren","Lounen","Арендовать","Орендувати","Изнајми","Alquilar","Affitta","Arrendar","استئجار"],
"Sell":["Vendre","Verkaufen","Verkopen","Verkafen","Продать","Продати","Продај","Vender","Vendi","Vender","بيع"],
"Invest":["Investir","Investieren","Investeren","Investéieren","Инвестировать","Інвестувати","Инвестирај","Invertir","Investi","Investir","استثمر"],
"Develop":["Développer","Entwickeln","Ontwikkelen","Entwéckelen","Развивать","Розвивати","Развијај","Desarrollar","Sviluppa","Desenvolver","تطوير"],
"All types":["Tous types","Alle Typen","Alle types","All Zorten","Все типы","Усі типи","Све врсте","Todos los tipos","Tutti i tipi","Todos os tipos","كل الأنواع"],
"Residential":["Résidentiel","Wohnen","Residentieel","Wunnimmobilien","Жилая","Житлова","Стамбено","Residencial","Residenziale","Residencial","سكني"],
"Commercial":["Commercial","Gewerbe","Commercieel","Kommerziell","Коммерческая","Комерційна","Пословно","Comercial","Commerciale","Comercial","تجاري"],
"Land":["Terrain","Grundstück","Grond","Terrain","Земля","Земля","Земљиште","Terreno","Terreno","Terreno","أرض"],
"New development":["Nouveau programme","Neubau","Nieuwbouw","Neie Projet","Новостройка","Новобудова","Нови пројекат","Obra nueva","Nuova costruzione","Novo empreendimento","تطوير جديد"],
"Any budget":["Tous budgets","Jedes Budget","Elk budget","All Budgeter","Любой бюджет","Будь-який бюджет","Било који буџет","Cualquier presupuesto","Qualsiasi budget","Qualquer orçamento","أي ميزانية"],
"Apply filters":["Appliquer les filtres","Filter anwenden","Filters toepassen","Filter uwenden","Применить фильтры","Застосувати фільтри","Примени филтере","Aplicar filtros","Applica filtri","Aplicar filtros","تطبيق عوامل التصفية"],
"Reset filters":["Réinitialiser les filtres","Filter zurücksetzen","Filters resetten","Filter zrécksetzen","Сбросить фильтры","Скинути фільтри","Ресетуј филтере","Restablecer filtros","Reimposta filtri","Limpar filtros","إعادة ضبط عوامل التصفية"],
"Request a presentation":["Demander une présentation","Präsentation anfordern","Presentatie aanvragen","Presentatioun ufroen","Запросить презентацию","Запросити презентацію","Затражи презентацију","Solicitar una presentación","Richiedi una presentazione","Solicitar uma apresentação","طلب عرض تقديمي"],
"Understand the place behind the property.":["Comprendre le lieu derrière le bien.","Verstehen Sie den Standort hinter der Immobilie.","Begrijp de locatie achter het vastgoed.","Verstitt d'Plaz hannert der Immobilie.","Поймите место, где находится недвижимость.","Зрозумійте місце розташування нерухомості.","Упознајте локацију некретнине.","Comprenda el lugar detrás de la propiedad.","Comprendi il luogo dietro l’immobile.","Compreenda o local por trás do imóvel.","افهم الموقع وراء العقار."],
"Location & market intelligence":["Intelligence géographique et de marché","Standort- und Marktintelligenz","Locatie- en marktinzichten","Standuert- a Maartintelligenz","География и аналитика рынка","Географія та аналітика ринку","Географија и тржишна аналитика","Inteligencia geográfica y de mercado","Intelligence geografica e di mercato","Inteligência geográfica e de mercado","ذكاء الموقع والسوق"],
"Decision support":["Aide à la décision","Entscheidungsunterstützung","Beslissingsondersteuning","Entscheedungshëllef","Поддержка принятия решений","Підтримка ухвалення рішень","Подршка одлучивању","Apoyo a la decisión","Supporto decisionale","Apoio à decisão","دعم اتخاذ القرار"],
"Make the numbers easier to understand.":["Rendez les chiffres plus faciles à comprendre.","Machen Sie Zahlen leichter verständlich.","Maak cijfers begrijpelijker.","Maacht d'Zuelen méi einfach ze verstoen.","Сделайте цифры понятнее.","Зробіть цифри зрозумілішими.","Учините бројке лакшим за разумевање.","Haga que las cifras sean más fáciles de entender.","Rendi i numeri più comprensibili.","Torne os números mais fáceis de entender.","اجعل الأرقام أسهل للفهم."],
"Mortgage payment estimator":["Estimateur de mensualité hypothécaire","Hypothekenrechner","Hypotheeklastencalculator","Hypothéik-Rechner","Калькулятор ипотечного платежа","Калькулятор іпотечного платежу","Калкулатор хипотекарне рате","Calculadora de cuota hipotecaria","Calcolatore rata mutuo","Calculadora de prestação hipotecária","حاسبة قسط الرهن العقاري"],
"Rental yield estimator":["Estimateur de rendement locatif","Mietrenditerechner","Huur-rendementscalculator","Locatiounsrendement-Rechner","Калькулятор доходности аренды","Калькулятор дохідності оренди","Калкулатор приноса од закупа","Calculadora de rentabilidad del alquiler","Calcolatore rendimento locativo","Calculadora de rendimento de arrendamento","حاسبة عائد الإيجار"],
"Investment scenario modeller":["Modélisateur de scénarios d’investissement","Investment-Szenariomodell","Investeringsscenariomodel","Investitiounsszenario-Modell","Моделирование инвестиционных сценариев","Моделювання інвестиційних сценаріїв","Модел инвестиционих сценарија","Modelo de escenarios de inversión","Modello di scenari d’investimento","Modelo de cenários de investimento","نموذج سيناريو الاستثمار"],
"Transaction readiness checklist":["Liste de préparation à la transaction","Checkliste zur Transaktionsvorbereitung","Checklist voor transactievoorbereiding","Checklëscht fir d'Transaktioun","Контрольный список подготовки сделки","Контрольний список підготовки угоди","Контролна листа за припрему трансакције","Lista de preparación de la transacción","Lista di preparazione alla transazione","Lista de preparação da transação","قائمة التحقق من جاهزية المعاملة"]
};
const INDEX=Object.fromEntries(LOCALES.map((x,i)=>[x[0],i]));
const SUPPORTED=new Set(LOCALES.map(x=>x[0]));
const norm=s=>String(s||"").replace(/\s+/g," ").trim();
let locale="en";
try{const saved=localStorage.getItem(KEY);const browser=(navigator.language||"en").toLowerCase().split("-")[0];locale=SUPPORTED.has(saved)?saved:(SUPPORTED.has(browser)?browser:"en");}catch{}
const original=new WeakMap(),attrs=new WeakMap();
function translate(value){const entry=I[norm(value)];return entry?entry[INDEX[locale]]:value;}
function apply(root){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 const nodes=[];while(walker.nextNode()){const n=walker.currentNode;if(!n.nodeValue.trim()||n.parentElement?.closest("script,style,noscript,textarea"))continue;nodes.push(n);}
 nodes.forEach(n=>{if(!original.has(n))original.set(n,n.nodeValue);const raw=original.get(n),key=norm(raw),v=I[key];if(v){const lead=raw.match(/^\s*/)[0],tail=raw.match(/\s*$/)[0];n.nodeValue=lead+v[INDEX[locale]]+tail;}else n.nodeValue=raw;});
 root.querySelectorAll?.("[title],[aria-label],[placeholder],[alt]").forEach(el=>["title","aria-label","placeholder","alt"].forEach(a=>{if(!el.hasAttribute(a))return;let saved=attrs.get(el);if(!saved){saved={};attrs.set(el,saved);}if(!(a in saved))saved[a]=el.getAttribute(a);el.setAttribute(a,translate(saved[a]));}));
}
function setLocale(code){
 if(!SUPPORTED.has(code))return;locale=code;try{localStorage.setItem(KEY,code);}catch{}
 document.documentElement.lang=code;document.documentElement.dir=code==="ar"?"rtl":"ltr";document.documentElement.dataset.luximmoLocale=code;
 apply(document);const select=document.getElementById("luximmo-language-select");if(select)select.value=code;
 window.dispatchEvent(new CustomEvent("luximmo:locale-change",{detail:{locale:code}}));
}
function mount(){
 if(document.getElementById("luximmo-language-select"))return;
 const host=document.querySelector(".nav-actions")||document.querySelector("#main-header .flex.items-center.gap-2")||document.querySelector("header .flex.items-center.justify-between")||document.querySelector("header");
 if(!host)return;
 const label=document.createElement("label");label.className="luximmo-language-control";label.setAttribute("aria-label","Interface language");
 const select=document.createElement("select");select.id="luximmo-language-select";select.setAttribute("aria-label","Interface language");select.title="Interface language";
 LOCALES.forEach(([code,name])=>{const o=document.createElement("option");o.value=code;o.textContent=name;select.append(o);});
 select.value=locale;select.addEventListener("change",()=>setLocale(select.value));label.append(select);host.append(label);
}
function boot(){
 const style=document.createElement("style");style.textContent=".luximmo-language-control{display:inline-flex;align-items:center;margin-inline:6px}.luximmo-language-control select{max-width:145px;min-height:34px;padding:5px 9px;border:1px solid rgba(196,163,106,.55);border-radius:8px;background:#102b35;color:#fff;font:600 11px/1.2 'DM Sans',sans-serif;cursor:pointer}.luximmo-language-control select:focus{outline:2px solid #c4a36a;outline-offset:2px}@media(max-width:640px){.luximmo-language-control select{max-width:118px}}";
 document.head.append(style);mount();setLocale(locale);
 const observer=new MutationObserver(records=>{records.forEach(r=>r.addedNodes.forEach(n=>{if(n.nodeType===Node.ELEMENT_NODE)apply(n);}));mount();});
 observer.observe(document.body,{subtree:true,childList:true});
 window.LUXIMMO_I18N={version:"1.0.0",locales:LOCALES.map(x=>({code:x[0],name:x[1]})),get locale(){return locale;},setLocale,
 audit(){const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);const visible=[];while(walker.nextNode()){const n=walker.currentNode;if(!n.nodeValue.trim()||n.parentElement?.closest("script,style,noscript,textarea"))continue;visible.push(n);}const missing=visible.filter(n=>!I[norm(original.get(n)||n.nodeValue)]);return {locale,visibleTextNodes:visible.length,translatedKeys:Object.keys(I).length,mappedTextNodes:visible.length-missing.length,unmappedTextNodes:missing.length,unmappedSamples:missing.slice(0,30).map(n=>norm(original.get(n)||n.nodeValue))};}};
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();