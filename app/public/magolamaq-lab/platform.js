const $=id=>document.getElementById(id);
const models=[
["Seedance 2.6","video","ByteDance","Video generation up to 4K with reference inputs","Text · image · video · audio"],
["Seedance 2.5","video","ByteDance","Reference-guided video generation","Text · image · video · audio"],
["Seedance 2.5 Draft","video","ByteDance","Fast draft previews","Text · image"],
["Seedance 2.5 Flash","video","ByteDance","Faster video generation tier","Text · image · references"],
["Seedance 2.0","video","ByteDance","Multimodal video generation","Text · image · video · audio"],
["Kling 4.5 Preview","video","Kuaishou","Text and first/last-frame video","Text · image frames"],
["Kling 4.0","video","Kuaishou","Video generation and editing","Text · frames · references"],
["Kling 3.0 Video","video","Kuaishou","Multi-shot video generation","Text · image"],
["Kling V3 Omni","video","Kuaishou","Multi-shot video with sound support","Text · image · audio"],
["Kling 2.6","video","Kuaishou","Visuals, voice, effects and atmosphere","Text · image · audio"],
["Wan 3.0","video","Alibaba","Multimodal video with native audio","Text · image · video · audio"],
["Wan 3.0 Prime","video","Alibaba","High-speed Wan generation tier","Text · image · audio"],
["Wan 2.7","video","Alibaba","Multimodal video and audio synthesis","Text · references"],
["Veo 3.1","video","Google","Video generation with audio","Text · image"],
["Veo 3.1 Fast","video","Google","Faster video generation tier","Text · image"],
["Gemini Omni Flash 1.2","video","Google","Conversational video generation and editing","Text · video · audio"],
["Runway Gen-4.5","video","Runway","Advanced multimodal video generation","Text · image · references"],
["Luma Ray 3.2","video","Luma","Text/image video with editing and reframing","Text · image"],
["Pixverse V7","video","Pixverse","Text and reference-guided video","Text · image · video · audio"],
["Pixverse 5.6","video","Pixverse","Video generation with native audio","Text · image"],
["MiniMax H3","video","MiniMax","Multimodal video generation","Text · image · audio"],
["Hailuo 2.3","video","MiniMax","Video generation model","Text · image"],
["LTX 2.5","video","Lightricks","Video up to 4K with native audio","Text · image · audio"],
["Grok Imagine Video","video","xAI","Generate and edit video","Text · image"],
["HappyHorse 1.1","video","Alibaba","Video generation model family","Text · references"],
["Nano Banana 3","image","Google","Image generation, precise edits and layers","Text · image references"],
["GPT Image 2.6 Sunburst","image","OpenAI","Image generation and editing","Text · image"],
["GPT Image 2.6 Flare","image","OpenAI","Fast image generation","Text"],
["GPT Image 2","image","OpenAI","General image generation","Text · image"],
["Seedream 5.5","image","ByteDance","Image generation and transparent backgrounds","Text · image"],
["Seedream 5.5 Layers","image","ByteDance","Decompose images into editable layers","Image"],
["Flux 3.1","image","Black Forest Labs","Text-to-image and masked local edits","Text · image"],
["Flux 3 Klein","image","Black Forest Labs","Fast, low-cost image generation and editing","Text · image"],
["Ideogram 4.6","image","Ideogram","Text rendering and precise image editing","Text · image"],
["Recraft 4.1","image","Recraft","Professional images and SVG vectors","Text · image"],
["Krea v3","image","Krea","Image generation with reference support","Text · image"],
["Qwen Image 2.0 Pro","image","Alibaba","Image generation and editing","Text · image"],
["MiniMax H3 Image","image","MiniMax","Image generation with multi-reference input","Text · up to 16 images"],
["Grok Imagine Image 2.0","image","xAI","Image generation and editing","Text · image"],
["Luma Photon Max","image","Luma","High-quality 2K image generation","Text · image"],
["Seed Audio 1.5","audio","ByteDance","Prompted speech, dubbing and translation","Text · voice reference"],
["Seed Audio 1.0","audio","ByteDance","Audio scenes: voices, effects and music","Text"],
["ElevenLabs Text to Speech","audio","ElevenLabs","Natural speech generation","Text · voice"],
["ElevenLabs Music V2.5","audio","ElevenLabs","Song and instrumental generation","Text"],
["Google Lyria 3 Pro","audio","Google","Long-form music generation","Text"],
["Mureka 9 Soundtrack","audio","Mureka","Soundtrack from reference image/video","Image · video · text"],
["MiniMax Speech 2.8","audio","MiniMax","Natural expressive text-to-speech","Text"],
["Cartesia Sonic 3.6","audio","Cartesia","Multilingual speech generation","Text"],
["MMAudio V2","audio","MMAudio","AI sound effects generation","Video · text"],
["Audio Separation","audio","Tool","Split mixed audio into stems","Audio"],
["CleanVoice","audio","Tool","Clean and normalize voice recordings","Audio"],
["Topaz Video Upscale","editing","Topaz","Video upscaling","Video"],
["Topaz Starlight 2.7","editing","Topaz","Diffusion video enhancement","Video"],
["Topaz Apollo","editing","Topaz","Frame interpolation and slow motion","Video"],
["WAND Smart Erase","editing","WAND","Remove overlays or blur selected areas","Video"],
["Depth Anything Video","editing","Depth Anything","Video depth-map estimation","Video"],
["LTX Video Compositing","editing","Lightricks","Blend elements into a shot","Video · image"],
["VEED Subtitles","editing","VEED","Burn styled subtitles into video","Video · transcript"],
["SAM 3.1 Video Segmentation","editing","Meta","Object segmentation and tracking","Video"],
["Camera Control","editing","Tool","Apply curated camera moves","Image · video"],
["Cine Cam","image","Tool","Cinema stills with camera and lens choices","Text · camera settings"],
["Meshy","3d","Meshy","Generate and edit 3D models","Text · image"],
["Qwen Edit Multiple Angles","3d","Alibaba","Generate novel camera angles","Image"],
["OmniHuman 2.0","video","ByteDance","Portrait and audio to talking video","Portrait · audio"],
["Kling Motion Control","video","Kuaishou","Animate image using reference motion","Image · reference video"],
["Kling Lipsync","video","Kuaishou","Lip-sync video generation","Video · audio"],
["HeyGen Photo Avatar","video","HeyGen","Turn still portrait and audio into talking video","Image · audio"],
["Bria Background Removal","editing","Bria","Remove image backgrounds","Image"],
["Magnific Upscaler","editing","Magnific","Creative image upscaling","Image"],
["BytePlus VOD Upscaler","editing","BytePlus","Video upscaling","Video"]
];
let activeFilter="all",selectedModel=null,mediaItems=[];
const safe=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function go(view){document.querySelectorAll(".app-view").forEach(x=>x.classList.toggle("active",x.id==="view-"+view));document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x.dataset.view===view));window.scrollTo({top:0,behavior:"smooth"});if(view==="models")renderModels();if(view==="projects")renderProjects();if(view==="workflows")renderWorkflows();if(view==="media")renderMedia();if(view==="usage")renderUsage();if(view==="aivideos")renderVideoHistory();if(view==="downloads")renderDownloads();}
document.querySelectorAll("[data-view]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.view)));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>go(b.dataset.go)));
document.querySelectorAll("[data-jump]").forEach(b=>b.addEventListener("click",()=>{go("timeline");setTimeout(()=>$(b.dataset.jump)?.scrollIntoView({behavior:"smooth",block:"center"}),80);}));
function renderModels(){const q=($("modelSearch").value||"").toLowerCase();const list=models.filter(m=>(activeFilter==="all"||m[1]===activeFilter)&&m.join(" ").toLowerCase().includes(q));$("modelGrid").innerHTML=list.map(m=>'<article class="model-card '+(selectedModel===m[0]?"selected":"")+'" data-model="'+safe(m[0])+'"><div class="model-top"><span class="model-category">'+safe(m[1].toUpperCase())+'</span><span class="model-status">NOT CONNECTED</span></div><b>'+safe(m[0])+'</b><p>'+safe(m[3])+'</p><span class="model-provider">'+safe(m[2])+' · CATALOG ENTRY</span></article>').join("")||'<div class="library-empty">No catalog entries match this search.</div>';document.querySelectorAll("[data-model]").forEach(el=>el.addEventListener("click",()=>selectModel(el.dataset.model)));$("homeModelCount").textContent=models.length;}
function selectModel(name){selectedModel=name;const m=models.find(x=>x[0]===name);if(!m)return;renderModels();$("modelDetail").innerHTML='<div class="model-category">'+safe(m[1].toUpperCase())+' / MODEL PROFILE</div><h3>'+safe(m[0])+'</h3><span class="detail-status">NOT CONNECTED · CATALOG ONLY</span><p>'+safe(m[3])+'</p><div class="detail-foot">PROVIDER / '+safe(m[2])+'<br>INPUTS / '+safe(m[4])+'<br>EXECUTION / NOT AVAILABLE IN THIS BUILD</div><label>Prompt / production brief<textarea id="modelPrompt" placeholder="Describe the shot, image, sound or transformation you want…"></textarea></label><button class="primary detail-action" disabled title="Provider integration is not configured">GENERATION UNAVAILABLE</button><div class="detail-foot">This is a catalog profile only. No request is sent and no generated result is claimed. A provider API or local model endpoint must be connected first.</div>';}
$("modelFilters").addEventListener("click",e=>{const b=e.target.closest("[data-filter]");if(!b)return;activeFilter=b.dataset.filter;document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("active",x===b));renderModels();});
$("modelSearch").addEventListener("input",renderModels);
let projects=JSON.parse(localStorage.getItem("magolamaq-projects")||"[]");
function updateCounts(){$("homeProjectCount").textContent=projects.length;$("homeWorkflowCount").textContent=workflows.length;$("homeMediaCount").textContent=mediaItems.length;}
function renderProjects(){$("projectList").innerHTML=projects.length?projects.map(p=>'<article class="project-tile"><span class="model-category">'+safe(p.type.toUpperCase())+'</span><h3>'+safe(p.title)+'</h3><p>Created '+safe(p.date)+' · LOCAL RECORD</p><small>Project workspace record saved in this browser.</small><br><button class="mini-btn" data-open-project="'+safe(p.id)+'">OPEN PROJECT</button> <button class="mini-btn" data-delete-project="'+safe(p.id)+'">DELETE</button></article>').join(""):'<div class="library-empty">No projects yet. Create a project to start a production record.</div>';document.querySelectorAll("[data-delete-project]").forEach(b=>b.addEventListener("click",()=>{projects=projects.filter(p=>p.id!==b.dataset.deleteProject);saveProjects();}));document.querySelectorAll("[data-open-project]").forEach(b=>b.addEventListener("click",()=>{const p=projects.find(x=>x.id===b.dataset.openProject);if(p){$("projectName").textContent=p.title.toUpperCase();$("projectState").textContent="LOCAL PROJECT · "+p.type.toUpperCase();go("timeline");}}));updateCounts();}
function saveProjects(){localStorage.setItem("magolamaq-projects",JSON.stringify(projects));renderProjects();}
function openProjectForm(){$("projectCreate").classList.toggle("open");$("projectTitle").focus();}
$("newProjectCard").addEventListener("click",openProjectForm);$("homeNewProject").addEventListener("click",()=>{go("projects");openProjectForm();});
$("saveProject").addEventListener("click",()=>{const title=$("projectTitle").value.trim();if(!title){$("projectTitle").focus();return;}projects.unshift({id:Date.now().toString(36),title,type:$("projectType").value,date:new Date().toLocaleDateString()});$("projectTitle").value="";$("projectCreate").classList.remove("open");saveProjects();$("projectName").textContent=title.toUpperCase();$("projectState").textContent="LOCAL PROJECT · UNSAVED MEDIA";});
let workflows=JSON.parse(localStorage.getItem("magolamaq-workflows")||"[]"),currentSteps=[],currentName="Untitled workflow";
const templates={film:["Cinematic short film",["Script & story","Image generation","Video generation","Editing & compositing","Music & sound","Upscale & delivery"]],campaign:["Visual campaign",["Script & story","Image generation","Editing & compositing","Upscale & delivery"]],world:["Digital world",["Script & story","3D environment","Image generation","Video generation","Editing & compositing"]]};
function renderWorkflows(){$("workflowName").textContent=currentName;$("workflowSteps").innerHTML=currentSteps.length?currentSteps.map((s,i)=>'<li><b>'+String(i+1).padStart(2,"0")+' / '+safe(s)+'</b> <button class="mini-btn" data-remove-step="'+i+'">REMOVE</button><div class="detail-foot">WAITING FOR CONNECTED TOOL</div></li>').join(""):'<li>Choose a template or add a production step.</li>';document.querySelectorAll("[data-remove-step]").forEach(b=>b.addEventListener("click",()=>{currentSteps.splice(+b.dataset.removeStep,1);renderWorkflows();}));updateCounts();}
document.querySelectorAll("[data-template]").forEach(b=>b.addEventListener("click",()=>{const t=templates[b.dataset.template];currentName=t[0];currentSteps=[...t[1]];renderWorkflows();}));
$("newWorkflow").addEventListener("click",()=>{currentName="Untitled workflow";currentSteps=[];renderWorkflows();});
$("addWorkflowStep").addEventListener("click",()=>{currentSteps.push($("workflowStepType").value);renderWorkflows();});
$("saveWorkflow").addEventListener("click",()=>{if(!currentSteps.length){$("workflowNote").textContent="Add at least one step before saving.";return;}workflows.unshift({name:currentName,steps:[...currentSteps],date:new Date().toLocaleDateString()});localStorage.setItem("magolamaq-workflows",JSON.stringify(workflows));$("workflowNote").textContent="Workflow saved locally. Execution remains unavailable until its tools are connected.";updateCounts();});
$("mediaImport").addEventListener("click",()=>$("file").click());
const originalLoad=window.loadMagolamaqMedia;
$("file").addEventListener("change",e=>{const f=e.target.files?.[0];if(!f||!f.type.startsWith("image/"))return;const url=URL.createObjectURL(f);mediaItems.unshift({name:f.name,url,size:f.size,type:"image"});renderMedia();updateCounts();});
function renderMedia(){$("mediaLibrary").innerHTML=mediaItems.length?mediaItems.map(m=>'<article class="library-item"><img src="'+m.url+'" alt=""><div>'+safe(m.name)+'<br>'+Math.round(m.size/1024)+' KB · SESSION ASSET</div></article>').join(""):'<div class="library-empty">No imported assets yet. Use IMPORT IMAGE or import from the Timeline Editor.</div>';}
$("platformClock").textContent=new Date().toLocaleString();
let libraryFilter="all",albums=JSON.parse(localStorage.getItem("magolamaq-albums")||"[]"),videoRecords=[],downloadRecords=[];
renderMedia=function(){const q=($("librarySearch")?.value||"").toLowerCase();const items=mediaItems.filter(m=>(libraryFilter==="all"||m.type===libraryFilter)&&(!q||m.name.toLowerCase().includes(q)));$("mediaLibrary").innerHTML=items.length?items.map(m=>`<article class="library-item">${m.type==="image"?`<img src="${m.url}" alt="">`:m.type==="video"?`<video src="${m.url}" controls></video>`:`<div class="audio-file">♫ AUDIO FILE</div>`}<div>${safe(m.name)}<br>${Math.max(1,Math.round(m.size/1024))} KB · ${safe(m.type.toUpperCase())}</div></article>`).join(""):`<div class="library-empty">No matching files. Upload images, video or audio to this library.</div>`;$("albumList").innerHTML=albums.map(a=>`<div class="album-card"><span>▱</span><b>${safe(a)}</b><small>Album</small></div>`).join("");$("libraryCount").textContent=mediaItems.length;$("libraryTotal").textContent=mediaItems.length+" files";$("allFilesCount").textContent=mediaItems.length+" items";updateCounts();};
function renderUsage(){if(!$("usageProjects"))return;$("usageProjects").textContent=projects.length;$("usageFiles").textContent=mediaItems.length;$("usageWorkflows").textContent=workflows.length;}
function renderVideoHistory(){$("videoHistory").innerHTML=videoRecords.length?videoRecords.map(v=>`<article class="project-tile"><span class="model-category">LOCAL EXPORT</span><h3>${safe(v.name)}</h3><p>${safe(v.meta)}</p><video controls src="${v.url}" style="width:100%;margin-top:8px"></video></article>`).join(""):`<div class="library-empty">No AI video generations yet. Provider generation is not connected. Local timeline exports will appear here when created.</div>`;}
function renderDownloads(){$("downloadHistory").innerHTML=downloadRecords.length?downloadRecords.map(v=>`<article class="project-tile"><span class="model-category">EXPORT FILE</span><h3>${safe(v.name)}</h3><p>${safe(v.meta)}</p><a class="download" href="${v.url}" download="${safe(v.name)}">↓ DOWNLOAD</a></article>`).join(""):`<div class="library-empty">No exports yet.</div>`;}
$("mediaImport").addEventListener("click",()=>$("libraryUpload").click());
$("libraryUpload").addEventListener("change",e=>{[...e.target.files].forEach(f=>{const type=f.type.startsWith("image/")?"image":f.type.startsWith("video/")?"video":f.type.startsWith("audio/")?"audio":null;if(type)mediaItems.unshift({name:f.name,url:URL.createObjectURL(f),size:f.size,type});});renderMedia();e.target.value="";});
$("libraryFilters").addEventListener("click",e=>{const b=e.target.closest("[data-library-filter]");if(!b)return;libraryFilter=b.dataset.libraryFilter;document.querySelectorAll("[data-library-filter]").forEach(x=>x.classList.toggle("active",x===b));renderMedia();});
$("librarySearch").addEventListener("input",renderMedia);
$("newAlbum").addEventListener("click",()=>{const name=prompt("Album name");if(name&&name.trim()){albums.push(name.trim());localStorage.setItem("magolamaq-albums",JSON.stringify(albums));renderMedia();}});
$("saveWorkspaceSettings").addEventListener("click",()=>{localStorage.setItem("magolamaq-workspace-name",$("workspaceDisplayName").value);localStorage.setItem("magolamaq-workspace-language",$("workspaceLanguage").value);$("settingsNote").textContent="Saved in this browser only.";});
const savedName=localStorage.getItem("magolamaq-workspace-name");if(savedName)$("workspaceDisplayName").value=savedName;
window.addEventListener("magolamaq:export",e=>{const v=e.detail,url=URL.createObjectURL(v.blob),record={name:v.name,meta:v.meta,url};videoRecords.unshift(record);downloadRecords.unshift(record);renderVideoHistory();renderDownloads();});
renderModels();renderProjects();renderWorkflows();renderMedia();updateCounts();
