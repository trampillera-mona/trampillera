(() => {
'use strict';
const defs={
ai:{title:'TOOGLE AI',sub:'INTELLIGENT SEARCH',color:0x35dcff,route:'/toogle/search/',type:'neural'},
news:{title:'TOOGLE NEWS',sub:'LATEST NEWS & EVENTS',color:0xffd34d,route:'/toogle/news/',type:'globe'},
science:{title:'TOOGLE SCIENCE',sub:'RESEARCH & DISCOVERY',color:0x4ce6ad,route:'/toogle/science/',type:'molecule'},
business:{title:'TOOGLE BUSINESS',sub:'COMPANIES & MARKETS',color:0xff9b45,route:'/toogle/business/',type:'city'},
maps:{title:'TOOGLE MAPS',sub:'MAPS & GEOGRAPHY',color:0xb98aff,route:'/toogle/maps/',type:'earth'}
};
const art={
ai:'<circle cx="160" cy="82" r="48"/><ellipse cx="160" cy="82" rx="22" ry="48"/><ellipse cx="160" cy="82" rx="48" ry="18"/><path d="M118 55 202 109M117 107 204 56M160 34v96"/>',
news:'<circle cx="160" cy="82" r="48"/><path d="M112 82h96M160 34c-22 26-22 70 0 96M160 34c22 26 22 70 0 96M122 54h76M122 110h76"/>',
science:'<path d="M160 30v35M160 99v35M126 48l25 22M194 48l-25 22M126 116l25-22M194 116l-25-22"/><circle cx="160" cy="82" r="13"/><circle cx="126" cy="48" r="10"/><circle cx="194" cy="48" r="10"/><circle cx="126" cy="116" r="10"/><circle cx="194" cy="116" r="10"/>',
business:'<path d="M105 130V78h28v52M141 130V48h34v82M183 130V66h31v64M98 130h124"/><path d="M151 60h7m-7 12h7m-7 12h7m-7 12h7M194 78h8m-8 12h8"/>',
maps:'<circle cx="160" cy="82" r="48"/><path d="M112 82h96M160 34c-22 26-22 70 0 96M160 34c22 26 22 70 0 96M122 54h76M122 110h76"/><path d="m185 58 12 8-5 14-13 4-7-12z"/>'
};
const st=document.createElement('style');
st.textContent='.module-card{isolation:isolate;min-height:190px!important;padding-top:112px!important;overflow:hidden}.toogle-scene-thumb{position:absolute;inset:0 0 auto;height:118px;overflow:hidden;pointer-events:none;z-index:1;opacity:.96}.toogle-scene-thumb:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,var(--scene-glow),transparent 68%)}.toogle-scene-thumb svg{position:absolute;width:100%;height:100%;inset:0;fill:none;stroke:var(--scene-accent);stroke-width:1.3;filter:drop-shadow(0 0 7px var(--scene-accent));animation:toogleFloat 9s ease-in-out infinite}.toogle-scene-thumb:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 40%,rgba(3,9,20,.9))}.module-card>[data-scene-content]{position:relative;z-index:3}.toogle-scene-hint{position:absolute;z-index:4;right:10px;top:9px;font-size:9px;letter-spacing:.1em;color:#eafaff;background:#061426b8;border:1px solid #ffffff33;border-radius:99px;padding:5px 8px}@keyframes toogleFloat{0%,100%{transform:translateY(2px) scale(.96)}50%{transform:translateY(-5px) scale(1.04)}}.toogle-immersive{position:fixed;inset:0;z-index:99999;background:#020712f7;color:#eefaff;display:none;flex-direction:column}.toogle-immersive.open{display:flex}.toogle-immersive header{display:flex;align-items:center;gap:10px;padding:13px 16px;background:#071426;border-bottom:1px solid #ffffff25}.toogle-immersive .grow{flex:1}.toogle-immersive button{border:1px solid #ffffff35;background:#10243b;color:white;border-radius:99px;padding:9px 13px;font:700 11px Inter,system-ui;cursor:pointer}.toogle-immersive button.primary{background:#087e9c}.toogle-immersive .stage{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;background:radial-gradient(ellipse at 50% 42%,#123653,#061426 55%,#020712)}.toogle-immersive canvas{display:block;width:100%;height:100%;touch-action:none}.toogle-immersive .caption{position:absolute;left:16px;bottom:15px;padding:10px 13px;border:1px solid #ffffff30;border-radius:12px;background:#061426c9;color:#c9dced;font:12px/1.5 Inter,system-ui;pointer-events:none}.toogle-immersive .caption b{display:block;color:white;font-size:10px;letter-spacing:.1em}.toogle-immersive .loading{position:absolute;inset:0;display:grid;place-items:center;color:#b9eaff;font:12px Inter,system-ui;letter-spacing:.12em}@media(max-width:600px){.toogle-immersive header{padding:10px}.toogle-immersive button{padding:8px 10px;font-size:10px}}@media(prefers-reduced-motion:reduce){.toogle-scene-thumb svg{animation:none}}';
document.head.append(st);
const modal=document.createElement('div');modal.className='toogle-immersive';
modal.innerHTML='<header><div><b id="imTitle">TOOGLE</b><div id="imSub" style="font:10px Inter,system-ui;color:#9fb7cc;letter-spacing:.12em;margin-top:4px"></div></div><div class="grow"></div><button id="imReset">RESET VIEW</button><button class="primary" id="imOpen">OPEN SEARCH ↗</button><button id="imClose" aria-label="Close">✕</button></header><div class="stage" id="imStage"><div class="loading" id="imLoading">INITIALIZING 3D SCENE…</div><div class="caption"><b>INTERACTIVE EXPLORATION</b>Drag to rotate · Scroll or pinch to zoom · Reset to restore</div></div>';
document.body.append(modal);
let THREE=null,renderer=null,scene=null,camera=null,group=null,active=null,drag=null,resizeFn=null;
const stage=modal.querySelector('#imStage');
function close(){modal.classList.remove('open');document.body.style.overflow='';if(renderer){renderer.setAnimationLoop(null);renderer.dispose();renderer.domElement.remove();renderer=null;}if(resizeFn)window.removeEventListener('resize',resizeFn);scene=camera=group=null;}
modal.querySelector('#imClose').onclick=close;modal.addEventListener('click',e=>{if(e.target===modal)close();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open'))close();});
function material(c,wire){return new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.25,roughness:.48,metalness:.3,wireframe:!!wire});}
function ball(g,r,c,wire,detail){const m=new THREE.Mesh(new THREE.SphereGeometry(r,detail||24,16),material(c,wire));g.add(m);return m;}
function line(g,a,b,c){const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a[0],a[1],a[2]),new THREE.Vector3(b[0],b[1],b[2])]);g.add(new THREE.Line(geo,new THREE.LineBasicMaterial({color:c,transparent:true,opacity:.7})));}
function makeScene(type,color){
 const g=new THREE.Group();
 if(type==='neural'){
  ball(g,1.35,color,true,36);const pts=[];
  for(let i=0;i<48;i++){const y=1-2*(i+.5)/48,r=Math.sqrt(1-y*y),a=i*2.399;pts.push([Math.cos(a)*r*1.38,y*1.38,Math.sin(a)*r*1.38]);}
  pts.forEach((p,i)=>{ball(g,.045,color,false,8).position.set(p[0],p[1],p[2]);[7,14].forEach(n=>line(g,p,pts[(i+n)%pts.length],color));});
  for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.62,.008,6,90),new THREE.MeshBasicMaterial({color:0x5c9dff,transparent:true,opacity:.55}));ring.rotation.set(i*.9,i*.7,0);g.add(ring);}
 }else if(type==='globe'||type==='earth'){
  ball(g,1.55,type==='globe'?0x245c8b:0x286779,false,48);ball(g,1.57,color,true,40);
  const pts=[[.3,.5,1.38],[-.8,.2,1.2],[.7,-.35,1.35],[-.2,-.6,1.35],[1,.1,.95]];
  pts.forEach(p=>{const v=new THREE.Vector3(p[0],p[1],p[2]).normalize().multiplyScalar(1.6);const pin=ball(g,.06,color,false,10);pin.position.copy(v);});
  for(let lat=-1;lat<=1;lat++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.57*Math.cos(lat*.55),.006,4,90),new THREE.MeshBasicMaterial({color:0x9bdcff,transparent:true,opacity:.32}));ring.rotation.x=Math.PI/2+lat*.22;g.add(ring);}
 }else if(type==='molecule'){
  const atoms=[[0,0,0,0x43e5aa,.22],[.8,.45,0,0x58d9ff,.17],[-.8,.45,0,0x58d9ff,.17],[.8,-.5,.25,0xff806b,.2],[-.8,-.5,-.25,0xff806b,.2],[0,.1,1,0xf2d36b,.18],[0,-.1,-1,0xf2d36b,.18]];
  atoms.forEach(a=>{const m=ball(g,a[4],a[3],false,20);m.position.set(a[0],a[1],a[2]);});atoms.slice(1).forEach(a=>line(g,[0,0,0],[a[0],a[1],a[2]],color));
  const orbit=new THREE.Mesh(new THREE.TorusGeometry(1.25,.009,6,100),new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:.6}));orbit.rotation.set(1.1,.3,.4);g.add(orbit);
 }else{
  const ground=new THREE.Mesh(new THREE.BoxGeometry(4.5,.08,3.3),new THREE.MeshStandardMaterial({color:0x102c3e,metalness:.6}));ground.position.y=-.1;g.add(ground);
  for(let x=-2;x<=2;x++)for(let z=-1;z<=1;z++){const h=.35+((x*x+z*z*3+Math.abs(x*z)*5)%7)*.16;const b=new THREE.Mesh(new THREE.BoxGeometry(.42,h,.42),new THREE.MeshStandardMaterial({color:0x23617a,emissive:color,emissiveIntensity:.12,metalness:.5}));b.position.set(x*.78,h/2,z*.85);g.add(b);const edge=new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry),new THREE.LineBasicMaterial({color:color}));edge.position.copy(b.position);g.add(edge);}
 }
 return g;
}
async function open(key){
 const d=defs[key];if(!d)return;active=key;modal.classList.add('open');document.body.style.overflow='hidden';
 modal.querySelector('#imTitle').textContent=d.title;modal.querySelector('#imSub').textContent=d.sub+' · INTERACTIVE 3D';modal.querySelector('#imLoading').style.display='grid';modal.querySelector('#imOpen').onclick=()=>location.href=d.route;
 try{
  if(!THREE)THREE=await import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js');
  if(!modal.classList.contains('open')||active!==key)return;
  if(renderer){renderer.setAnimationLoop(null);renderer.dispose();renderer.domElement.remove();}
  scene=new THREE.Scene();scene.background=new THREE.Color(0x061426);scene.fog=new THREE.Fog(0x061426,7,16);
  camera=new THREE.PerspectiveCamera(45,stage.clientWidth/Math.max(1,stage.clientHeight),.1,100);camera.position.set(0,0,6.5);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.35));renderer.setSize(stage.clientWidth,stage.clientHeight);stage.insertBefore(renderer.domElement,stage.firstChild);
  scene.add(new THREE.AmbientLight(0xffffff,.8));const light=new THREE.PointLight(d.color,22,30);light.position.set(3,4,5);scene.add(light);
  group=makeScene(d.type,d.color);scene.add(group);const grid=new THREE.GridHelper(14,28,0x17445c,0x102a3b);grid.position.y=-2.1;scene.add(grid);
  modal.querySelector('#imLoading').style.display='none';
  resizeFn=()=>{if(renderer&&camera){camera.aspect=stage.clientWidth/Math.max(1,stage.clientHeight);camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight);}};window.addEventListener('resize',resizeFn,{passive:true});
  renderer.setAnimationLoop(()=>{if(!modal.classList.contains('open'))return;if(group){group.rotation.y+=.0025;group.rotation.x+=.0004;}renderer.render(scene,camera);});
  modal.querySelector('#imReset').onclick=()=>{if(group)group.rotation.set(0,0,0);if(camera)camera.position.set(0,0,6.5);};
  const canvas=renderer.domElement,pointers=new Map();let pinchBase=0,pinchZoom=6.5;const distance=()=>{const p=[...pointers.values()];return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);};canvas.onpointerdown=e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(pointers.size===2){pinchBase=distance();pinchZoom=camera.position.z;}else drag={x:e.clientX,y:e.clientY};};canvas.onpointermove=e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size>=2){const d=distance();if(d&&pinchBase)camera.position.z=Math.max(3.5,Math.min(10,pinchZoom*pinchBase/d));}else if(drag&&group){group.rotation.y+=(e.clientX-drag.x)*.008;group.rotation.x+=(e.clientY-drag.y)*.008;drag={x:e.clientX,y:e.clientY};}};const release=e=>{pointers.delete(e.pointerId);drag=null;if(pointers.size===1){const p=[...pointers.values()][0];drag={x:p.x,y:p.y};}else if(!pointers.size)pinchBase=0;};canvas.onpointerup=release;canvas.onpointercancel=release;canvas.onwheel=e=>{e.preventDefault();camera.position.z=Math.max(3.5,Math.min(10,camera.position.z+e.deltaY*.008));};
 }catch(err){modal.querySelector('#imLoading').textContent='3D ENGINE UNAVAILABLE — CHECK CONNECTION OR WEBGL SUPPORT';console.warn('TOOGLE 3D scene unavailable',err);}
}
document.querySelectorAll('.module-card[data-card]').forEach(card=>{
 const key=card.dataset.card;if(!defs[key])return;const thumb=document.createElement('div');thumb.className='toogle-scene-thumb';thumb.style.setProperty('--scene-accent','#'+defs[key].color.toString(16).padStart(6,'0'));thumb.style.setProperty('--scene-glow','#'+defs[key].color.toString(16).padStart(6,'0')+'44');thumb.innerHTML='<svg viewBox="0 0 320 164" aria-hidden="true">'+art[key]+'</svg>';card.insertBefore(thumb,card.children[1]||null);
 const hint=document.createElement('span');hint.className='toogle-scene-hint';hint.textContent='OPEN 3D SCENE ↗';card.append(hint);
 card.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();open(key);},true);card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopImmediatePropagation();open(key);}},true);card.setAttribute('aria-label',defs[key].title+' — open interactive 3D scene');
});
})();