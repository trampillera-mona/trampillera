(()=>{'use strict';
const catalogUrl='/toogle/catalog/';
const focusPlan=[
{x:12,place:'dinosaur ridge'},{x:28,place:'mountain pass'},{x:47,place:'great waterfall'},{x:91,place:'mountain city'},{x:73,place:'highland cliffs'},{x:40,place:'river valley'},{x:57,place:'waterfall basin'},{x:95,place:'future city overlook'},{x:32,place:'old valley route'},{x:82,place:'mountain observatory'},{x:52,place:'waterfall plateau'},{x:88,place:'mountain citadel'},{x:63,place:'river crossing'},{x:21,place:'green highlands'},{x:36,place:'rocky valley'},{x:97,place:'city skyline'},{x:85,place:'mountain residence'},{x:77,place:'cliffside structure'},{x:69,place:'highland energy ridge'},{x:86,place:'mountain fortress'},{x:45,place:'waterfall gardens'},{x:26,place:'upper valley'},{x:17,place:'green plateau'},{x:55,place:'waterfall forest'},{x:66,place:'river gorge'},{x:49,place:'open mountain sky'},{x:14,place:'ancient ridge'},{x:34,place:'valley panorama'},{x:75,place:'mountain route'},{x:93,place:'city communications tower'}
];
const style=document.createElement('style');
style.textContent=`
#toogleCategoryDock{position:sticky;bottom:0;z-index:80;width:100%;padding:10px max(14px,calc((100vw - 1380px)/2)) calc(10px + env(safe-area-inset-bottom));border-top:1px solid rgba(103,232,249,.34);background:rgba(3,12,25,.92);backdrop-filter:blur(12px);box-shadow:0 -12px 35px rgba(0,0,0,.25)}
#toogleCategoryDock .dock-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 auto 8px;max-width:1380px}
#toogleCategoryDock .dock-title{font:800 10px/1.3 Inter,system-ui;letter-spacing:.16em;text-transform:uppercase;color:#b9eefa}
#toogleCategoryDock .dock-count{font:10px Inter,system-ui;color:#90aabd}
#toogleCategoryDock .dock-list{display:flex;flex-wrap:wrap;gap:6px;max-width:1380px;margin:auto}
#toogleCategoryDock .dock-chip{appearance:none;border:1px solid rgba(135,206,235,.34);border-radius:999px;padding:7px 11px;background:rgba(5,25,44,.92);color:#e4faff;font:600 10px/1.1 Inter,system-ui;text-transform:lowercase;cursor:pointer;white-space:nowrap}
#toogleCategoryDock .dock-chip:focus-visible,#toogleCategoryDock .dock-chip:hover{background:#087e9c;border-color:#67e8f9;outline:2px solid #67e8f9;outline-offset:2px}
#toogleCategoryDock .dock-chip[data-status="planned"]{color:#d0d9e2;border-style:dashed}
#toogleCategoryDock .dock-note{max-width:1380px;margin:7px auto 0;color:#9db2c4;font:10px/1.35 Inter,system-ui}
.toogle-category-window{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;padding:18px;background:#020915;color:#f1fbff;overflow:auto}
.toogle-category-window.is-open{display:flex}
.toogle-category-window .scene-image{position:absolute;inset:0;overflow:hidden;background:#061426}
.toogle-category-window .scene-image img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 50%;transform:scale(1.12);filter:saturate(1.2) contrast(1.08) brightness(1.06);transition:object-position 1.65s cubic-bezier(.22,.61,.36,1),transform 1.65s cubic-bezier(.22,.61,.36,1)}
.toogle-category-window .scene-image:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(2,8,18,.36),rgba(2,8,18,.10) 50%,rgba(2,8,18,.32)),linear-gradient(180deg,rgba(2,8,18,.22),transparent 25%,transparent 65%,rgba(2,8,18,.4))}
.toogle-category-window .window-top{position:absolute;z-index:2;top:0;left:0;right:0;display:flex;align-items:center;gap:12px;padding:16px 20px;background:linear-gradient(180deg,rgba(3,12,26,.76),rgba(3,12,26,.10))}
.toogle-category-window .window-brand{font:700 10px Inter,system-ui;letter-spacing:.2em;color:#c7f5ff}
.toogle-category-window .window-close{margin-left:auto;border:1px solid #ffffff55;border-radius:999px;background:#06172dcc;color:#fff;padding:9px 13px;font:700 11px Inter,system-ui;cursor:pointer}
.toogle-category-window .window-card{position:relative;z-index:1;width:min(620px,100%);margin:70px auto 48px;padding:clamp(20px,4vw,34px);border:1px solid rgba(196,239,255,.38);border-radius:22px;background:rgba(3,15,31,.70);backdrop-filter:blur(8px);box-shadow:0 24px 80px rgba(0,0,0,.34)}
.toogle-category-window .window-kicker{font:700 10px Inter,system-ui;letter-spacing:.18em;color:#8eeaff;text-transform:uppercase}
.toogle-category-window h2{margin:10px 0 9px;font:800 clamp(25px,5vw,42px)/1.05 Inter,system-ui;color:white}
.toogle-category-window .window-description{margin:0;color:#e0edf7;font:14px/1.65 Inter,system-ui;max-width:56ch}
.toogle-category-window .window-place{display:inline-flex;margin-top:18px;padding:6px 10px;border:1px solid #a9eaff55;border-radius:999px;background:#082b43a8;color:#c8f5ff;font:10px Inter,system-ui;letter-spacing:.08em;text-transform:uppercase}
.toogle-category-window .window-tags{display:flex;flex-wrap:wrap;gap:7px;margin-top:18px}
.toogle-category-window .window-tag{border:1px solid #ffffff30;border-radius:999px;padding:6px 9px;color:#e0f3ff;background:#061a30a8;font:10px Inter,system-ui}
.toogle-category-window .window-status{display:inline-flex;margin-top:18px;border-radius:999px;padding:6px 10px;font:700 10px Inter,system-ui;letter-spacing:.1em}
.toogle-category-window .window-status.available{background:#0c624b99;border:1px solid #57e7b5;color:#b7ffe6}
.toogle-category-window .window-status.planned{background:#5a451899;border:1px solid #e6c56b;color:#ffe9ad}
.toogle-category-window .window-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:22px}
.toogle-category-window .window-action{display:inline-flex;align-items:center;justify-content:center;border:1px solid #67e8f9;border-radius:999px;padding:11px 16px;background:linear-gradient(100deg,#087e9c,#1559a5);color:white;text-decoration:none;font:700 11px Inter,system-ui}
.toogle-category-window .window-secondary{background:#071a2dbb;border-color:#ffffff50}
.toogle-category-window .window-foot{position:absolute;z-index:2;bottom:14px;left:18px;right:18px;text-align:center;color:#c6d8e8;font:10px Inter,system-ui;letter-spacing:.08em;text-shadow:0 1px 3px #000}
@media(max-width:700px){#toogleCategoryDock{padding:9px 10px calc(9px + env(safe-area-inset-bottom))}#toogleCategoryDock .dock-list{flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;padding:2px 2px 7px;scrollbar-width:thin}#toogleCategoryDock .dock-chip{padding:8px 10px;font-size:10px}#toogleCategoryDock .dock-note{font-size:9px}.toogle-category-window{padding:10px;align-items:flex-start}.toogle-category-window .window-top{padding:12px}.toogle-category-window .window-card{margin:74px auto 48px;padding:20px 17px}.toogle-category-window .window-description{font-size:13px}}
@media(prefers-reduced-motion:reduce){.toogle-category-window .scene-image img{transition:none!important}}
`;
document.head.append(style);
const dock=document.createElement('section');dock.id='toogleCategoryDock';dock.setAttribute('aria-label','TOOGLE search categories');
dock.innerHTML='<div class="dock-head"><span class="dock-title">TOOGLE MASTER CATALOG</span><span class="dock-count" id="toogleDockCount">loading…</span></div><div class="dock-list" id="toogleDockList"></div><div class="dock-note">30 quick shortcuts · open the full catalog for all 100 modules</div>';
const footer=document.querySelector('body > footer');if(footer)footer.before(dock);else document.body.append(dock);
const win=document.createElement('section');win.className='toogle-category-window';win.id='toogleCategoryWindow';win.setAttribute('role','dialog');win.setAttribute('aria-modal','true');win.setAttribute('aria-labelledby','toogleWindowTitle');
win.innerHTML='<div class="scene-image" aria-hidden="true"><img alt=""></div><div class="window-top"><span class="window-brand">TRAMPILLERA × TOOGLE · MASTER CATALOG</span><button class="window-close" type="button" aria-label="Close category window">CLOSE ✕</button></div><article class="window-card"><div class="window-kicker" id="toogleWindowKicker">SEARCH VERTICAL</div><h2 id="toogleWindowTitle">TOOGLE</h2><p class="window-description" id="toogleWindowDescription"></p><span class="window-place" id="toogleWindowPlace"></span><div class="window-tags" id="toogleWindowTags"></div><span class="window-status" id="toogleWindowStatus"></span><div class="window-actions" id="toogleWindowActions"></div></article><div class="window-foot">PANORAMIC EXPLORATION · SELECT ANOTHER CATEGORY FROM HOME</div>';
document.body.append(win);
const modalImg=win.querySelector('.scene-image img');
const close=()=>{win.classList.remove('is-open');document.body.style.overflow='';};
win.querySelector('.window-close').addEventListener('click',close);
win.addEventListener('click',e=>{if(e.target===win)close();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&win.classList.contains('is-open'))close();});
function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function openCategory(item,index){
 const plan=focusPlan[index]||{x:50,place:'panoramic valley'};
 const source=document.getElementById('landscapeBackdropImg')||document.querySelector('.toogle-brand-backdrop img');
 if(source)modalImg.src=source.currentSrc||source.src;
 modalImg.style.setProperty('object-position','50% 50%','important');
 modalImg.style.setProperty('transform','scale(1.12)','important');
 win.querySelector('#toogleWindowKicker').textContent='SEARCH VERTICAL · '+String(index+1).padStart(2,'0');
 win.querySelector('#toogleWindowTitle').textContent=item.title;
 win.querySelector('#toogleWindowDescription').textContent=item.description;
 win.querySelector('#toogleWindowPlace').textContent='SCENE · '+plan.place;
 const tags=win.querySelector('#toogleWindowTags');tags.replaceChildren();
 item.tags.split(/[·,]/).map(x=>x.trim()).filter(Boolean).slice(0,7).forEach(x=>tags.append(node('span','window-tag',x)));
 const status=win.querySelector('#toogleWindowStatus');status.className='window-status '+(item.available?'available':'planned');status.textContent=item.available?'AVAILABLE · SEARCH ROUTE CONNECTED':'PLANNED · ENGINE NOT CONNECTED';
 const actions=win.querySelector('#toogleWindowActions');actions.replaceChildren();
 const primary=node('a','window-action',item.available?'OPEN '+item.shortName+' SEARCH ↗':'VIEW MASTER CATALOG ROADMAP ↗');primary.href=item.href||catalogUrl;actions.append(primary);
 const secondary=node('a','window-action window-secondary','MASTER CATALOG');secondary.href=catalogUrl;actions.append(secondary);
 win.classList.add('is-open');document.body.style.overflow='hidden';
 const move=()=>{modalImg.style.setProperty('object-position',plan.x+'% 50%','important');modalImg.style.setProperty('transform','scale(1.18)','important');};
 requestAnimationFrame(()=>requestAnimationFrame(move));
}
async function init(){
 const list=dock.querySelector('#toogleDockList');
 try{
  const response=await fetch(catalogUrl,{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)throw new Error('Catalog response '+response.status);
  const markup=await response.text();
  const parsed=new DOMParser().parseFromString(markup,'text/html');
  const cards=[...parsed.querySelectorAll('.card')];
  if(!cards.length)throw new Error('No catalog entries found');
  cards.slice(0,30).forEach((card,index)=>{
   const heading=card.querySelector('h3')?.textContent.trim()||'TOOGLE CATEGORY';
   const title=heading.replace(/^\d+\s*[·.-]\s*/,'').trim();
   const shortName=title.replace(/^TOOGLE\s+/i,'').trim();
   const description=card.querySelector('p')?.textContent.trim()||'Explore this TOOGLE search direction.';
   const tags=card.querySelector('.tags')?.textContent.trim()||'Discovery · Research';
   const available=!!card.querySelector('.status.live');
   const href=card.querySelector('a.open')?.getAttribute('href')||catalogUrl;
   const item={title,shortName,description,tags,available,href};
   const button=node('button','dock-chip',shortName.toLowerCase());
   button.type='button';button.dataset.status=available?'available':'planned';
   button.setAttribute('aria-label','Open '+title+' panoramic category window');
   button.addEventListener('click',()=>openCategory(item,index));list.append(button);
  });
  dock.querySelector('#toogleDockCount').textContent=cards.length+' modules · 30 quick shortcuts';
 }catch(error){
  dock.querySelector('#toogleDockCount').textContent='catalog unavailable';
  const link=node('a','dock-chip','open master catalog');link.href=catalogUrl;list.append(link);
  console.warn('TOOGLE category dock could not load Master Catalog',error);
 }
}
init();
})();