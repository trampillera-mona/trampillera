/* NYAM-NYAM geographic discovery engine.
 * GeoJSON clustering and optional PMTiles vector mode share the same category filters.
 * Fixture pins remain explicitly unverified demo data.
 */
(function(){
'use strict';
const STYLE_URLS={light:'https://tiles.openfreemap.org/styles/liberty',dark:'https://tiles.openfreemap.org/styles/dark'};
const RASTER_STYLES={
 topographic:{tiles:['https://a.tile.opentopomap.org/{z}/{x}/{y}.png','https://b.tile.opentopomap.org/{z}/{x}/{y}.png','https://c.tile.opentopomap.org/{z}/{x}/{y}.png'],attribution:'Map data © OpenStreetMap contributors · Topographic tiles © OpenTopoMap (CC-BY-SA)'},
 satellite:{tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],attribution:'Imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community'}
};
const BUILDING_SOURCE='nyam-openfreemap-buildings',BUILDING_LAYER='nyam-3d-buildings',PINS_SOURCE='nyam-discovery-pins';
const CLUSTER_LAYER='nyam-discovery-clusters',CLUSTER_COUNT_LAYER='nyam-discovery-cluster-count',POINT_LAYER='nyam-discovery-unclustered-point';
const PMTILES_SOURCE_LAYER='discovery_pins';
const SCOPE_ORDER=['city','region','country','sea'];
const SCOPE_RANK={city:0,region:1,country:2,sea:3};
const SCOPES={
 city:{label:'Melaka City',short:'CITY · MELAKA',center:[102.2485,2.1965],zoom:15.8,pitch:52,bearing:-18,description:'Neighbourhood-level food discovery, individual venues and 3D building volumes where source data supports them.'},
 region:{label:'Melaka Region',short:'REGION · MELAKA',center:[102.25,2.28],zoom:10.2,pitch:30,bearing:0,description:'District hubs and regional food destinations across Melaka and nearby areas.'},
 country:{label:'Malaysia',short:'COUNTRY · MALAYSIA',center:[109,4.1],zoom:5.8,pitch:12,bearing:0,description:'A national discovery overview. City hubs are illustrative until local catalogs are verified.'},
 sea:{label:'Southeast Asia',short:'ASEAN · SOUTHEAST ASIA',center:[106,6.5],zoom:4.1,pitch:0,bearing:0,description:'A regional gateway view for Southeast Asia. Country and city catalogs will be activated as they are verified.'}
};
const CATEGORIES=['street-food','market','dining','cafe','hub'];
let map=null,initializing=false,allData=null,buildingsEnabled=true,clustersEnabled=true,activeCategories=new Set(CATEGORIES),activeScope='city',selectedFeature=null,pmtilesUrl=null,pinsMode='geojson',activeBasemap='standard';
const el=id=>document.getElementById(id);
const H=window.NYAMMapHelpers;
if(!H)throw new Error('NYAM map helpers did not load.');
function scopeForZoom(z){return H.inferScopeFromZoom(z)}
function setStatus(message){const node=el('mapError');if(node){node.hidden=!message;node.textContent=message||''}}
function allCategoriesActive(){return CATEGORIES.every(category=>activeCategories.has(category))}
function categoryFilter(){return H.buildCategoryFilter(Array.from(activeCategories),false)}
function vectorPinFilter(){return ['all',categoryFilter(),['<=',['match',['get','minScope'],'city',0,'region',1,'country',2,'sea',3,0],SCOPE_RANK[activeScope]]]}
function resolvePmtilesUrl(){
 const container=el('nyamDiscoveryMap');
 const params=new URLSearchParams(window.location.search);
 const raw=params.get('pinsPmtiles')||(container&&container.dataset.pmtilesUrl)||'';
 if(!raw)return null;
 try{
  const url=new URL(raw,window.location.href);
  if(url.protocol!=='https:'&&url.origin!==window.location.origin)throw new Error('PMTiles URL must use HTTPS or the same origin.');
  if(url.protocol!=='https:'&&url.protocol!=='http:')throw new Error('Unsupported PMTiles URL protocol.');
  return url.href;
 }catch(error){setStatus('PMTiles URL ignored: '+(error.message||'invalid URL'));return null}
}
function ensurePmtilesProtocol(){
 if(window.__nyamPmtilesProtocolRegistered)return true;
 if(!window.pmtiles||!window.pmtiles.Protocol||!window.maplibregl||!window.maplibregl.addProtocol)return false;
 const protocol=new window.pmtiles.Protocol();
 window.maplibregl.addProtocol('pmtiles',protocol.tile);
 window.__nyamPmtilesProtocol=protocol;
 window.__nyamPmtilesProtocolRegistered=true;
 return true;
}
function updateExternalLink(){
 const link=el('openMelakaMap');if(!link||!map)return;
 const c=map.getCenter(),lat=c.lat.toFixed(5),lng=c.lng.toFixed(5);
 link.href=H.buildOsmSearchUrl(selectedFeature&&selectedFeature.properties&&selectedFeature.properties.title||'food and restaurants',selectedFeature&&selectedFeature.properties&&selectedFeature.properties.city||SCOPES[activeScope].label,lat,lng,map.getZoom());
}
function updateScopeUi(id){
 activeScope=SCOPES[id]?id:'sea';const s=SCOPES[activeScope];
 document.querySelectorAll('[data-map-scope]').forEach(b=>{const active=b.dataset.mapScope===activeScope;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 if(el('mapScopeLabel'))el('mapScopeLabel').textContent=s.short;
 if(el('mapCurrentScope'))el('mapCurrentScope').textContent=s.label;
 if(el('mapScopeDescription'))el('mapScopeDescription').textContent=s.description;
 if(el('mapZoomLabel')&&map)el('mapZoomLabel').textContent='Zoom '+map.getZoom().toFixed(1);
 updateExternalLink();refreshPinData();
}
function visibleFeatures(){
 if(!allData)return[];
 return H.filterGeoJsonByCategories(allData,Array.from(activeCategories),activeScope,SCOPE_RANK).features;
}
function updateCategoryUi(){
 document.querySelectorAll('[data-map-category]').forEach(button=>{
  const id=button.dataset.mapCategory;
  const active=id==='all'?allCategoriesActive():activeCategories.has(id);
  button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
 });
}
function updateResultCount(){
 const node=el('mapResultCount');if(!node)return;
 if(pinsMode==='pmtiles'){node.textContent='PMTiles vector layer · '+activeCategories.size+' of '+CATEGORIES.length+' categories enabled';return}
 node.textContent=visibleFeatures().length+' demo points in this scope';
}
function refreshPinData(){
 if(!map||!map.getSource(PINS_SOURCE))return;
 if(pinsMode==='pmtiles'){
  if(map.getLayer(POINT_LAYER))map.setFilter(POINT_LAYER,vectorPinFilter());
 }else{
  const source=map.getSource(PINS_SOURCE);
  if(source&&source.setData)source.setData({type:'FeatureCollection',features:visibleFeatures()});
 }
 updateResultCount();
}
function setBuildingVisibility(){
 if(!map||!map.getLayer(BUILDING_LAYER))return;
 const visible=buildingsEnabled&&map.getZoom()>=15;
 map.setLayoutProperty(BUILDING_LAYER,'visibility',visible?'visible':'none');
 if(el('mapLayerLabel'))el('mapLayerLabel').textContent=visible?'3D buildings · city scale':'3D buildings available at city scale';
}
function setClusterVisibility(){
 if(!map)return;
 [CLUSTER_LAYER,CLUSTER_COUNT_LAYER].forEach(id=>{if(map.getLayer(id))map.setLayoutProperty(id,'visibility',clustersEnabled?'visible':'none')});
}
function addBuildings(){
 if(map.getSource(BUILDING_SOURCE))return;
 map.addSource(BUILDING_SOURCE,{type:'vector',url:'https://tiles.openfreemap.org/planet'});
 const label=(map.getStyle().layers||[]).find(l=>l.type==='symbol'&&l.layout&&l.layout['text-field']);
 map.addLayer({id:BUILDING_LAYER,type:'fill-extrusion',source:BUILDING_SOURCE,'source-layer':'building',minzoom:15,filter:['!=',['get','hide_3d'],true],paint:{'fill-extrusion-color':['interpolate',['linear'],['coalesce',['get','render_height'],6],0,'#dfd6c7',18,'#b8a995',60,'#6f8f8c',150,'#3a6b6e'],'fill-extrusion-height':['interpolate',['linear'],['zoom'],15,0,15.6,['coalesce',['get','render_height'],6]],'fill-extrusion-base':['interpolate',['linear'],['zoom'],15,0,15.6,['coalesce',['get','render_min_height'],0]],'fill-extrusion-opacity':.86}},label&&label.id);
 setBuildingVisibility();
}
function addGeoJsonPinLayers(){
 if(map.getSource(PINS_SOURCE))return;
 map.addSource(PINS_SOURCE,{type:'geojson',data:{type:'FeatureCollection',features:visibleFeatures()},cluster:true,clusterMaxZoom:13,clusterRadius:48});
 map.addLayer({id:CLUSTER_LAYER,type:'circle',source:PINS_SOURCE,filter:['has','point_count'],paint:{'circle-color':'#134e4a','circle-radius':['step',['get','point_count'],16,10,22,50,28],'circle-stroke-width':2,'circle-stroke-color':'#d4af37'}});
 map.addLayer({id:CLUSTER_COUNT_LAYER,type:'symbol',source:PINS_SOURCE,filter:['has','point_count'],layout:{'text-field':['get','point_count_abbreviated'],'text-size':12},paint:{'text-color':'#fefce8'}});
 map.addLayer({id:POINT_LAYER,type:'circle',source:PINS_SOURCE,filter:['!', ['has','point_count']],paint:{'circle-color':['match',['get','category'],'market','#d96d56','cafe','#b58a38','street-food','#d96d56','dining','#315b3e','#557b83'],'circle-radius':['interpolate',['linear'],['zoom'],4,4,12,7,16,9],'circle-stroke-width':2,'circle-stroke-color':'#fffaf0'}});
 setClusterVisibility();
}
function addPmtilesPinLayer(){
 if(!map.getSource(PINS_SOURCE))map.addSource(PINS_SOURCE,{type:'vector',url:'pmtiles://'+pmtilesUrl});
 if(!map.getLayer(POINT_LAYER))map.addLayer({id:POINT_LAYER,type:'circle',source:PINS_SOURCE,'source-layer':PMTILES_SOURCE_LAYER,filter:vectorPinFilter(),paint:{'circle-color':['match',['get','category'],'market','#d96d56','cafe','#b58a38','street-food','#d96d56','dining','#315b3e','#557b83'],'circle-radius':['interpolate',['linear'],['zoom'],4,4,12,7,16,9],'circle-stroke-width':2,'circle-stroke-color':'#fffaf0'}});
 if(el('mapClustersToggle')){el('mapClustersToggle').disabled=true;el('mapClustersToggle').checked=false;el('mapClustersToggle').parentElement.title='PMTiles vector mode uses source features; prebuilt clusters are not included in this archive.'}
 if(el('mapLayerLabel'))el('mapLayerLabel').textContent='PMTiles vector pins · no client clusters';
}
function addPinLayers(){
 if(pinsMode==='pmtiles')addPmtilesPinLayer();
 else addGeoJsonPinLayers();
}
function showSelected(feature){
 if(!feature)return;
 selectedFeature=feature;const p=feature.properties||{},coords=feature.geometry.coordinates,panel=el('mapSelectedPin');
 if(!panel)return;
 panel.hidden=false;el('mapPinTitle').textContent=p.title||'Food discovery point';
 el('mapPinMeta').textContent=[p.city,p.countryCode,p.category].filter(Boolean).join(' · ');
 el('mapPinStatus').textContent=p.verified===true?'Verified place':'Sample preview pin · not verified';
 const link=el('mapPinOsm');
 link.href=H.buildOsmSearchUrl(p.title||'food',p.city||'',Number(coords[1]),Number(coords[0]));
 link.textContent='Open real map search ↗';updateExternalLink();
}
function hideSelected(){selectedFeature=null;if(el('mapSelectedPin'))el('mapSelectedPin').hidden=true;updateExternalLink()}
function onMapClick(event){
 if(!map)return;
 if(pinsMode==='geojson'&&map.getLayer(CLUSTER_LAYER)){
  const cluster=map.queryRenderedFeatures(event.point,{layers:[CLUSTER_LAYER]})[0];
  if(cluster){
   const source=map.getSource(PINS_SOURCE),id=cluster.properties.cluster_id;
   source.getClusterExpansionZoom(id,(error,zoom)=>{if(!error)map.easeTo({center:cluster.geometry.coordinates,zoom:zoom+.2,duration:550})});
   return;
  }
 }
 const pin=map.getLayer(POINT_LAYER)?map.queryRenderedFeatures(event.point,{layers:[POINT_LAYER]})[0]:null;
 if(pin)showSelected(pin);else hideSelected();
}
function attachStyleLayers(){
 try{
  addBuildings();addPinLayers();setBuildingVisibility();setClusterVisibility();refreshPinData();setStatus('');
 }catch(error){setStatus('Map layers could not be initialized: '+(error.message||'unknown error'))}
}
function rasterStyle(kind,theme){
 const spec=RASTER_STYLES[kind];
 return {version:8,sources:{'nyam-raster-base':{type:'raster',tiles:spec.tiles,tileSize:256,attribution:spec.attribution}},layers:[{id:'nyam-raster-background',type:'background',paint:{'background-color':theme==='dark'?'#101815':'#e9e4d8'}},{id:'nyam-raster-layer',type:'raster',source:'nyam-raster-base',paint:{'raster-opacity':1,'raster-brightness-min':theme==='dark'?.02:0,'raster-brightness-max':theme==='dark'?.62:1,'raster-saturation':theme==='dark'?.72:1}}]};
}
function currentStyle(theme){
 return activeBasemap==='standard'?STYLE_URLS[theme==='dark'?'dark':'light']:rasterStyle(activeBasemap,theme);
}
function updateBasemapUi(){
 document.querySelectorAll('[data-map-style]').forEach(button=>{const active=button.dataset.mapStyle===activeBasemap;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active))});
 const dayNight=el('mapDayNightToggle');
 if(dayNight){const dark=document.documentElement.dataset.theme==='dark';dayNight.setAttribute('aria-pressed',String(dark));dayNight.textContent=dark?'☀ Day mode':'☾ Night mode'}
}
function applyTheme(theme){
 if(!map)return;
 const style=currentStyle(theme),key=activeBasemap+':'+theme;
 if(map.__nyamStyleKey===key)return;
 map.__nyamStyleKey=key;map.setStyle(style,{diff:false});
 map.once('style.load',attachStyleLayers);
 updateBasemapUi();
}
function setBasemap(kind){
 if(!['standard','topographic','satellite'].includes(kind))return;
 activeBasemap=kind;updateBasemapUi();
 if(map){map.__nyamStyleKey=null;applyTheme(document.documentElement.dataset.theme==='dark'?'dark':'light')}
}
function setActiveCategories(next){
 activeCategories=new Set(next);
 if(activeCategories.size===0)activeCategories=new Set(CATEGORIES);
 updateCategoryUi();refreshPinData();
}
function toggleCategory(category){
 if(category==='all'){setActiveCategories(CATEGORIES);return}
 const next=new Set(activeCategories);
 if(next.has(category)){if(next.size>1)next.delete(category)}
 else next.add(category);
 setActiveCategories(next);
}
function syncFullscreenUi(){
 const wrap=document.querySelector('.map-canvas-wrap'),button=el('mapFullscreenToggle');
 if(!wrap||!button)return;
 const active=document.fullscreenElement===wrap||document.webkitFullscreenElement===wrap||wrap.classList.contains('is-fullscreen-fallback');
 button.setAttribute('aria-pressed',String(active));
 button.setAttribute('aria-label',active?'Exit full screen map':'Open map in full screen');
 button.innerHTML=active?'⤢ <span>Exit full screen</span>':'⛶ <span>Full screen</span>';
 document.documentElement.classList.toggle('map-fullscreen-lock',wrap.classList.contains('is-fullscreen-fallback'));
 requestAnimationFrame(resize);
}
async function toggleMapFullscreen(){
 const wrap=document.querySelector('.map-canvas-wrap');
 if(!wrap)return;
 if(document.fullscreenElement===wrap||document.webkitFullscreenElement===wrap){
  try{const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document)}catch(_){}
  return;
 }
 if(wrap.classList.contains('is-fullscreen-fallback')){
  wrap.classList.remove('is-fullscreen-fallback');syncFullscreenUi();return;
 }
 const request=wrap.requestFullscreen||wrap.webkitRequestFullscreen;
 if(request){
  try{
   await request.call(wrap,{navigationUI:'hide'});
   if(document.fullscreenElement===wrap||document.webkitFullscreenElement===wrap){syncFullscreenUi();return}
  }catch(_){}
 }
 wrap.classList.add('is-fullscreen-fallback');syncFullscreenUi();
}
function bindControls(){
 document.addEventListener('fullscreenchange',syncFullscreenUi);
 document.addEventListener('webkitfullscreenchange',syncFullscreenUi);
 document.addEventListener('keydown',event=>{if(event.key==='Escape'){const wrap=document.querySelector('.map-canvas-wrap');if(wrap&&wrap.classList.contains('is-fullscreen-fallback')){wrap.classList.remove('is-fullscreen-fallback');syncFullscreenUi()}}});
 document.querySelectorAll('[data-map-category]').forEach(button=>button.addEventListener('click',()=>toggleCategory(button.dataset.mapCategory)));
 const buildingToggle=el('mapBuildingsToggle'),clusterToggle=el('mapClustersToggle');
 if(buildingToggle)buildingToggle.addEventListener('change',()=>{buildingsEnabled=buildingToggle.checked;setBuildingVisibility()});
 if(clusterToggle)clusterToggle.addEventListener('change',()=>{clustersEnabled=clusterToggle.checked;setClusterVisibility()});
 if(el('mapPinClose'))el('mapPinClose').addEventListener('click',hideSelected);
 document.querySelectorAll('[data-map-style]').forEach(button=>button.addEventListener('click',()=>setBasemap(button.dataset.mapStyle)));
 const dayNight=el('mapDayNightToggle');
 if(dayNight)dayNight.addEventListener('click',()=>{const globalToggle=el('themeToggle');if(globalToggle)globalToggle.click()});
 updateBasemapUi();updateCategoryUi();
}
async function init(){
 if(map||initializing)return;
 const container=el('nyamDiscoveryMap');if(!container)return;
 if(!window.maplibregl){setStatus('Map engine did not load. Check your connection and reload.');return}
 initializing=true;
 try{
  const response=await fetch('./data/discovery-pins.geojson',{cache:'no-cache'});
  if(!response.ok)throw new Error('Discovery data unavailable (HTTP '+response.status+').');
  allData=await response.json();
  if(!allData||allData.type!=='FeatureCollection'||!Array.isArray(allData.features))throw new Error('Discovery GeoJSON is not a valid FeatureCollection.');
  pmtilesUrl=resolvePmtilesUrl();
  if(!pmtilesUrl&&container.dataset.manifestUrl){
   pmtilesUrl=await H.loadLatestPinsUrl({manifestUrl:container.dataset.manifestUrl,baseUrl:container.dataset.pmtilesBaseUrl||undefined,timeoutMs:2500});
  }
  if(pmtilesUrl&&!ensurePmtilesProtocol()){setStatus('PMTiles library is unavailable; continuing with the GeoJSON discovery source.');pmtilesUrl=null}
  pinsMode=pmtilesUrl?'pmtiles':'geojson';
  if(el('mapClustersToggle')){el('mapClustersToggle').disabled=pinsMode==='pmtiles';if(pinsMode==='geojson')el('mapClustersToggle').parentElement.title='Cluster nearby GeoJSON discovery pins.'}
  const initialTheme=document.documentElement.dataset.theme==='dark'?'dark':'light';
  const initialStyle=currentStyle(initialTheme);
  map=new window.maplibregl.Map({container:container,style:initialStyle,center:SCOPES.city.center,zoom:SCOPES.city.zoom,pitch:SCOPES.city.pitch,bearing:SCOPES.city.bearing,maxPitch:65,attributionControl:{compact:true},canvasContextAttributes:{antialias:true}});
  map.__nyamStyleKey=activeBasemap+':'+initialTheme;
  map.addControl(new window.maplibregl.NavigationControl({visualizePitch:true}),'top-right');
  map.addControl(new window.maplibregl.ScaleControl({maxWidth:100,unit:'metric'}),'bottom-right');
  map.on('load',attachStyleLayers);
  map.on('style.load',()=>{if(!map.getSource(PINS_SOURCE))attachStyleLayers()});
  map.on('click',onMapClick);
  map.on('mousemove',event=>{
   const layers=[CLUSTER_LAYER,POINT_LAYER].filter(id=>map.getLayer(id));
   const hits=layers.length?map.queryRenderedFeatures(event.point,{layers}):[];
   map.getCanvas().style.cursor=hits.length?'pointer':'';
  });
  map.on('zoomend',()=>{
   const next=scopeForZoom(map.getZoom());
   if(next!==activeScope)updateScopeUi(next);
   else if(el('mapZoomLabel'))el('mapZoomLabel').textContent='Zoom '+map.getZoom().toFixed(1);
   setBuildingVisibility();
  });
  map.on('moveend',updateExternalLink);
  map.on('error',event=>{
   const message=event&&event.error&&event.error.message||'Map resources are temporarily unavailable.';
   if(pinsMode==='pmtiles'&&/pmtiles|discovery_pins|tile/i.test(message))setStatus('PMTiles source could not be read: '+message+' · GeoJSON preview remains available after removing the PMTiles URL.');
   else setStatus('Some map resources are unavailable. The basemap may be temporarily degraded.');
  });
  window.addEventListener('resize',resize,{passive:true});
  const observer=new MutationObserver(()=>applyTheme(document.documentElement.dataset.theme));
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  bindControls();updateScopeUi(scopeForZoom(map.getZoom()));
  if(pinsMode==='pmtiles')setStatus('PMTiles vector mode selected. Archive availability and source-layer schema must be verified separately.');
 }catch(error){setStatus(error.message||'The discovery map could not be initialized.')}
 finally{initializing=false}
}
function resize(){if(map)map.resize()}
function setScope(id){
 const preset=SCOPES[id];if(!preset)return;
 activeScope=id;updateScopeUi(id);
 if(!map){init().then(()=>{if(map)map.flyTo({center:preset.center,zoom:preset.zoom,pitch:preset.pitch,bearing:preset.bearing,duration:1000,essential:true})});return}
 map.flyTo({center:preset.center,zoom:preset.zoom,pitch:preset.pitch,bearing:preset.bearing,duration:1000,essential:true});
}
document.querySelectorAll('[data-map-scope]').forEach(button=>button.addEventListener('click',()=>setScope(button.dataset.mapScope)));
// Bind fullscreen independently of map/data initialization so the control remains usable if map tiles or discovery data fail.
const fullscreenButton=el('mapFullscreenToggle');
if(fullscreenButton)fullscreenButton.addEventListener('click',toggleMapFullscreen);
document.addEventListener('fullscreenchange',syncFullscreenUi);
document.addEventListener('webkitfullscreenchange',syncFullscreenUi);
window.NYAMMap={init,resize,setScope,get map(){return map},scopes:SCOPES,categories:CATEGORIES,get mode(){return pinsMode},get activeCategories(){return Array.from(activeCategories)},setCategories:setActiveCategories};
if(el('map')&&el('map').classList.contains('active'))init();
})();