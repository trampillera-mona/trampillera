/* MAGOLAMAQ Production Desk v0.2
   Browser-local production planning layer. No cloud persistence or AI execution is implied. */
(() => {
  const $ = (id) => document.getElementById(id);
  const KEY = "magolamaq-production-v02";
  const emptyDb = () => ({ scripts: [], characters: [], locations: [], shots: [], checks: {} });
  const normalizeDb = (value) => {
    const base = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const empty = emptyDb();
    return {
      ...empty, ...base,
      scripts: Array.isArray(base.scripts) ? base.scripts : [],
      characters: Array.isArray(base.characters) ? base.characters : [],
      locations: Array.isArray(base.locations) ? base.locations : [],
      shots: Array.isArray(base.shots) ? base.shots.map((shot, index) => ({ ...shot, recordId: shot.recordId || ("legacy-" + index + "-" + String(shot.id || "shot")) })) : [],
      checks: base.checks && typeof base.checks === "object" ? base.checks : {}
    };
  };
  const read = () => { try { return normalizeDb(JSON.parse(localStorage.getItem(KEY))); } catch { return emptyDb(); } };
  let db = read();
  let cloudReady = false;
  let cloudQueue = Promise.resolve();
  const cloudVersions = new Map();
  const saveLocal = () => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch { setCloudState("LOCAL STORAGE FULL OR BLOCKED", "warning"); return false; }
  };
  const save = () => {
    saveLocal();
    render();
    if (db.cloudProjectId && cloudReady) syncCloudProject();
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const nav = document.querySelector(".platform-nav");
  if (!nav || $("productionDesk")) return;

  const entries = [
    ["script","✎","SCRIPT & STORY"],["characters","♙","CHARACTERS"],["locations","⌖","LOCATIONS"],["shots","▤","SHOT LIST"],["board","▦","PRODUCTION BOARD"]
  ];
  const anchor = nav.querySelector('[data-view="timeline"]');
  entries.forEach(([view,icon,label]) => {
    const b=document.createElement("button"); b.className="nav-item"; b.dataset.view=view; b.innerHTML="<span>"+icon+"</span> "+label; nav.insertBefore(b,anchor);
  });
  const main = document.querySelector(".workspace-main");
  const desk = document.createElement("section"); desk.id="productionDesk"; desk.className="app-view production-desk";
  desk.innerHTML = `
    <div class="view-heading"><div><div class="section-kicker">MAGOLAMAQ · PRODUCTION DEVELOPMENT</div><h2 id="prodTitle">Production desk</h2><p>Build the creative foundation of a film or digital-world project before generation and shooting.</p></div><span class="status-chip">LOCAL PROJECT DATA</span></div>
    <div class="prod-cloud-panel">
      <div class="prod-cloud-heading"><b>PROJECT CORE · v0.3.1</b><span id="prodCloudState">CHECKING DATABASE SESSION…</span></div>
      <div class="prod-cloud-controls">
        <select id="prodCloudProjects" aria-label="Open cloud project"><option value="">Select a PostgreSQL project…</option></select>
        <input id="prodCloudTitle" maxlength="160" placeholder="New cloud project title">
        <button type="button" class="primary" id="prodCloudCreate">CREATE CLOUD PROJECT</button>
        <button type="button" class="mini-btn" id="prodCloudSave">SAVE TO CLOUD</button>
        <a id="prodCloudLogin" href="/control/">ADMIN SIGN IN</a>
      </div>
      <p id="prodCloudNote">Local browser records remain available. Cloud sync is enabled only after an authenticated TRAMPILLERA admin session is verified.</p>
    </div>
    <div class="prod-tabs" role="tablist"><button class="active" data-prod-tab="script">SCRIPT</button><button data-prod-tab="characters">CHARACTERS</button><button data-prod-tab="locations">LOCATIONS</button><button data-prod-tab="shots">SHOT LIST</button><button data-prod-tab="board">BOARD</button></div>
    <div class="prod-panel active" id="prod-script">
      <div class="prod-columns"><div class="prod-card"><div class="prod-card-head"><div><span class="section-kicker">01 / STORY DEVELOPMENT</span><h3>Script & story</h3></div><span class="status-chip">DRAFTING</span></div>
        <form id="scriptForm" class="prod-form"><label>Title<input id="scriptTitle" required placeholder="Working title"></label><label>Format<select id="scriptFormat"><option>Feature film</option><option>Short film</option><option>Series episode</option><option>Documentary</option><option>Commercial</option><option>Digital world narrative</option></select></label><label>Logline<textarea id="scriptLogline" rows="3" placeholder="A one-sentence premise…"></textarea></label><label>Story treatment<textarea id="scriptBody" rows="8" placeholder="Premise, world, conflict, characters, progression and ending…"></textarea></label><button class="primary" type="submit">SAVE STORY DOCUMENT</button></form>
      </div><div class="prod-card"><span class="section-kicker">STORY DOCUMENTS</span><h3>Saved drafts</h3><div id="scriptList" class="prod-list"></div><p class="prod-note">Drafts are stored in this browser only. No AI writing service is connected.</p></div></div>
    </div>
    <div class="prod-panel" id="prod-characters"><div class="prod-columns"><div class="prod-card"><span class="section-kicker">02 / CAST & IDENTITY</span><h3>Character studio</h3><form id="characterForm" class="prod-form"><label>Character name<input id="charName" required placeholder="Character name"></label><label>Role<input id="charRole" placeholder="Lead · supporting · antagonist…"></label><label>Age / appearance<input id="charLook" placeholder="Age, silhouette, distinguishing traits"></label><label>Biography<textarea id="charBio" rows="5" placeholder="Background, motivation, conflict, voice…"></textarea></label><label>Continuity notes<textarea id="charContinuity" rows="3" placeholder="Wardrobe, props, visual rules, reference requirements…"></textarea></label><button class="primary" type="submit">ADD CHARACTER</button></form></div><div class="prod-card"><span class="section-kicker">CHARACTER REGISTER</span><h3>Cast bible</h3><div id="characterList" class="prod-list"></div></div></div></div>
    <div class="prod-panel" id="prod-locations"><div class="prod-columns"><div class="prod-card"><span class="section-kicker">03 / WORLD & SETTING</span><h3>Locations & environments</h3><form id="locationForm" class="prod-form"><label>Location name<input id="locName" required placeholder="Location / environment"></label><label>Type<select id="locType"><option>Interior</option><option>Exterior</option><option>Landscape</option><option>Virtual environment</option><option>Vehicle / moving set</option></select></label><label>Time & atmosphere<input id="locMood" placeholder="Dawn · rain · warm practical light…"></label><label>Environment description<textarea id="locDesc" rows="5" placeholder="Architecture, geography, materials, weather, soundscape…"></textarea></label><label>Continuity rules<textarea id="locRules" rows="3" placeholder="Spatial layout, recurring objects, lighting and geography…"></textarea></label><button class="primary" type="submit">ADD LOCATION</button></form></div><div class="prod-card"><span class="section-kicker">WORLD REGISTER</span><h3>Location bible</h3><div id="locationList" class="prod-list"></div></div></div></div>
    <div class="prod-panel" id="prod-shots"><div class="prod-card"><div class="prod-card-head"><div><span class="section-kicker">04 / CAMERA & COVERAGE</span><h3>Shot list</h3></div><span class="status-chip">PRE-PRODUCTION</span></div><form id="shotForm" class="prod-form shot-form"><label>Scene<input id="shotScene" required placeholder="Scene 01"></label><label>Shot ID<input id="shotId" required placeholder="01A"></label><label>Shot size<select id="shotSize"><option>Extreme wide</option><option>Wide</option><option>Full</option><option>Medium</option><option>Close-up</option><option>Extreme close-up</option><option>Insert / detail</option></select></label><label>Camera movement<select id="shotMove"><option>Static</option><option>Pan / tilt</option><option>Dolly</option><option>Tracking</option><option>Crane / jib</option><option>Handheld</option><option>Orbit</option><option>Drone</option></select></label><label>Lens / frame<input id="shotLens" placeholder="35mm · 2.39:1 · 24fps"></label><label>Action & visual description<textarea id="shotDesc" rows="3" placeholder="What happens in frame? Composition, blocking, light…"></textarea></label><label>Audio / dialogue<input id="shotAudio" placeholder="Dialogue, ambience, music, effects"></label><button class="primary" type="submit">ADD SHOT TO LIST</button></form><div id="shotList" class="shot-table"></div></div></div>
    <div class="prod-panel" id="prod-board"><div class="prod-card"><div class="prod-card-head"><div><span class="section-kicker">05 / PRODUCTION MANAGEMENT</span><h3>Production board</h3></div><span class="status-chip">PLANNING VIEW</span></div><div class="prod-metrics" id="prodMetrics"></div><div class="prod-columns"><div><h3>Development checklist</h3><div class="prod-checks"><label><input type="checkbox" data-check="concept"> Concept and creative brief</label><label><input type="checkbox" data-check="script"> Script / treatment</label><label><input type="checkbox" data-check="cast"> Character bible</label><label><input type="checkbox" data-check="world"> Location and world bible</label><label><input type="checkbox" data-check="shots"> Shot list and coverage</label><label><input type="checkbox" data-check="assets"> Visual references and assets</label><label><input type="checkbox" data-check="pipeline"> Production pipeline approved</label></div></div><div><h3>Production gates</h3><div class="gate-row"><b>CONCEPT</b><span>Creative definition</span></div><div class="gate-row"><b>PRE-PRODUCTION</b><span>Script · cast · locations · shots</span></div><div class="gate-row"><b>PRODUCTION</b><span>Assets · generation · capture</span></div><div class="gate-row"><b>POST-PRODUCTION</b><span>Edit · sound · grade · VFX</span></div><div class="gate-row"><b>DELIVERY</b><span>QC · masters · distribution</span></div></div></div><p class="prod-note">Checklist state is local to this browser. This board tracks planning; it does not claim that production tasks or rendering have executed.</p></div></div>
    <div class="prod-footer"><span>MAGOLAMAQ PRODUCTION DESK · v0.2</span><span>LOCAL STORAGE · NO CLOUD SYNC · NO AI PROVIDER EXECUTION</span></div>`;
  main.appendChild(desk);

  function switchView(view) {
    document.querySelectorAll(".app-view").forEach(x=>x.classList.toggle("active",x.id==="view-"+view || x.id==="productionDesk" && ["script","characters","locations","shots","board"].includes(view)));
    document.querySelectorAll(".nav-item").forEach(x=>x.classList.toggle("active",x.dataset.view===view));
    if(["script","characters","locations","shots","board"].includes(view)) setTab(view);
    window.scrollTo({top:0,behavior:"smooth"});
  }
  document.querySelectorAll(".nav-item[data-view]").forEach(b=>b.addEventListener("click",()=>switchView(b.dataset.view)));
  document.querySelector("[data-open-production-core]")?.addEventListener("click",()=>switchView("script"));
  document.querySelectorAll("[data-prod-tab]").forEach(b=>b.addEventListener("click",()=>setTab(b.dataset.prodTab)));
  function setTab(tab){document.querySelectorAll("[data-prod-tab]").forEach(b=>b.classList.toggle("active",b.dataset.prodTab===tab));document.querySelectorAll(".prod-panel").forEach(p=>p.classList.toggle("active",p.id==="prod-"+tab));$("prodTitle").textContent=({script:"Script & story",characters:"Character studio",locations:"Locations & environments",shots:"Shot list",board:"Production board"})[tab];}
  function card(item,kind){const title=kind==="script"?item.title:kind==="characters"?item.name:kind==="locations"?item.name:item.id+" · "+item.scene;const detail=kind==="script"?item.logline:kind==="characters"?[item.role,item.look,item.bio].filter(Boolean).join(" · "):kind==="locations"?[item.type,item.mood,item.desc].filter(Boolean).join(" · "):[item.size,item.move,item.lens,item.desc].filter(Boolean).join(" · ");return '<article class="prod-item"><div><b>'+esc(title)+'</b><p>'+esc(detail||"No description added.")+'</p><small>'+esc(item.date||"LOCAL RECORD")+'</small></div><button class="mini-btn" data-delete="'+kind+'" data-id="'+esc(item.id)+'">DELETE</button></article>';}
  function render(){
    $("scriptList").innerHTML=db.scripts.length?db.scripts.map(x=>card(x,"script")).join(""):'<div class="prod-empty">No story documents saved.</div>';
    $("characterList").innerHTML=db.characters.length?db.characters.map(x=>card(x,"characters")).join(""):'<div class="prod-empty">No characters registered.</div>';
    $("locationList").innerHTML=db.locations.length?db.locations.map(x=>card(x,"locations")).join(""):'<div class="prod-empty">No locations registered.</div>';
    $("shotList").innerHTML=db.shots.length?'<table><thead><tr><th>SCENE / ID</th><th>SHOT</th><th>CAMERA</th><th>DESCRIPTION</th><th></th></tr></thead><tbody>'+db.shots.map(x=>'<tr><td>'+esc(x.scene)+'<br><b>'+esc(x.id)+'</b></td><td>'+esc(x.size)+'</td><td>'+esc(x.move)+'<br>'+esc(x.lens)+'</td><td>'+esc(x.desc)+'</td><td><button class="mini-btn" data-delete="shots" data-id="'+esc(x.recordId||x.id)+'">×</button></td></tr>').join("")+'</tbody></table>':'<div class="prod-empty">No shots in the list yet.</div>';
    $("prodMetrics").innerHTML=[["STORY DOCS",db.scripts.length],["CHARACTERS",db.characters.length],["LOCATIONS",db.locations.length],["SHOT RECORDS",db.shots.length]].map(([a,b])=>'<div><span>'+a+'</span><b>'+b+'</b></div>').join("");
    document.querySelectorAll("[data-check]").forEach(c=>c.checked=!!(db.checks||{})[c.dataset.check]);
    const total=db.scripts.length+db.characters.length+db.locations.length+db.shots.length;
    $("platformClock").textContent="PRODUCTION DESK · "+total+" RECORDS";
  }
  const bind=(form,fields,target,make)=>$(form).addEventListener("submit",e=>{e.preventDefault();const v={};fields.forEach(id=>v[id]=$(id).value.trim());v.date=new Date().toLocaleDateString();v.id=make?make(v):Date.now().toString(36);if(target==="shots")v.recordId=window.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8);db[target].unshift(v);$(form).reset();save();});
  bind("scriptForm",["title","format","logline","body"],"scripts");
  bind("characterForm",["name","role","look","bio","continuity"],"characters");
  bind("locationForm",["name","type","mood","desc","rules"],"locations");
  bind("shotForm",["scene","id","size","move","lens","desc","audio"],"shots",v=>v.id||Date.now().toString(36));
  desk.addEventListener("click",e=>{const b=e.target.closest("[data-delete]");if(!b)return;const key=b.dataset.delete;db[key]=db[key].filter(x=>(key==="shots"?(x.recordId||x.id):x.id)!==b.dataset.id);save();});
  desk.addEventListener("change",e=>{if(e.target.matches("[data-check]")){db.checks=db.checks||{};db.checks[e.target.dataset.check]=e.target.checked;save();}});
  async function cloudRequest(path, options = {}) {
    const response = await fetch("/api/magolamaq" + path, {
      credentials: "same-origin",
      cache: "no-store",
      ...options,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) }
    });
    let body = {};
    try { body = await response.json(); } catch {}
    if (!response.ok) {
      const error = new Error(body.error || ("Cloud request failed (" + response.status + ")."));
      error.status = response.status;
      error.currentVersion = body.currentVersion;
      throw error;
    }
    return body;
  }
  function setCloudState(message, tone = "neutral") {
    const el = $("prodCloudState");
    if (el) { el.textContent = message; el.dataset.tone = tone; }
  }
  function cloudPayload(source = db) {
    const value = normalizeDb(source);
    delete value.cloudProjectId;
    delete value.cloudVersion;
    return value;
  }
  function syncCloudProject() {
    const projectId = db.cloudProjectId;
    if (!projectId || !cloudReady) return Promise.resolve();
    const snapshot = cloudPayload(JSON.parse(JSON.stringify(db)));
    cloudQueue = cloudQueue.then(async () => {
      const expectedVersion = cloudVersions.get(projectId) || Number(db.cloudVersion) || 1;
      try {
        const result = await cloudRequest("/projects/" + encodeURIComponent(projectId), {
          method: "PATCH",
          body: JSON.stringify({ expectedVersion, productionData: snapshot })
        });
        cloudVersions.set(projectId, result.item.version);
        if (db.cloudProjectId === projectId) {
          db.cloudVersion = result.item.version;
          saveLocal();
        }
        setCloudState("SAVED · POSTGRESQL · v" + result.item.version, "success");
      } catch (error) {
        if (error.status === 409) {
          setCloudState("SYNC CONFLICT · RELOAD PROJECT BEFORE SAVING", "warning");
        } else if (error.status === 401) {
          cloudReady = false;
          setCloudState("SESSION EXPIRED · SIGN IN AGAIN", "warning");
        } else {
          setCloudState("CLOUD SAVE FAILED · LOCAL COPY RETAINED", "warning");
        }
        const note = $("prodCloudNote");
        if (note) note.textContent = error.message;
      }
    });
    return cloudQueue;
  }
  async function refreshCloudProjects() {
    const result = await cloudRequest("/projects");
    const select = $("prodCloudProjects");
    const active = db.cloudProjectId || "";
    select.innerHTML = '<option value="">Select a PostgreSQL project…</option>' +
      result.items.map(item => '<option value="' + esc(item.id) + '">' + esc(item.title) + ' · ' + esc(item.format) + '</option>').join("");
    select.value = active;
    return result.items;
  }
  async function loadCloudProject(projectId) {
    if (!projectId) return;
    try {
      const result = await cloudRequest("/projects/" + encodeURIComponent(projectId));
      const item = result.item;
      db = normalizeDb(item.productionData);
      db.cloudProjectId = item.id;
      db.cloudVersion = item.version;
      cloudVersions.set(item.id, item.version);
      saveLocal();
      render();
      $("projectName").textContent = item.title;
      $("projectState").textContent = "POSTGRESQL PROJECT · v" + item.version;
      setCloudState("OPEN · POSTGRESQL · v" + item.version, "success");
      if ($("prodCloudTitle")) $("prodCloudTitle").value = item.title;
    } catch (error) {
      setCloudState(error.status === 401 ? "SESSION EXPIRED" : "PROJECT LOAD FAILED", "warning");
    }
  }
  async function createCloudProject() {
    const title = $("prodCloudTitle").value.trim();
    if (!title) { setCloudState("ENTER A PROJECT TITLE", "warning"); $("prodCloudTitle").focus(); return; }
    try {
      const result = await cloudRequest("/projects", {
        method: "POST",
        body: JSON.stringify({ title, format: "Feature Film", productionData: cloudPayload() })
      });
      const item = result.item;
      db.cloudProjectId = item.id;
      db.cloudVersion = item.version;
      cloudVersions.set(item.id, item.version);
      saveLocal();
      await refreshCloudProjects();
      $("prodCloudProjects").value = item.id;
      $("projectName").textContent = item.title;
      $("projectState").textContent = "POSTGRESQL PROJECT · v" + item.version;
      setCloudState("CREATED · POSTGRESQL · v" + item.version, "success");
    } catch (error) {
      setCloudState(error.status === 401 ? "SIGN IN REQUIRED" : "PROJECT CREATE FAILED", "warning");
    }
  }
  async function initializeCloud() {
    try {
      const status = await cloudRequest("/status");
      cloudReady = status.persistence === "POSTGRESQL";
      await refreshCloudProjects();
      setCloudState("CONNECTED · POSTGRESQL · ADMIN SESSION", "success");
      $("prodCloudNote").textContent = "Cloud project data is stored in TRAMPILLERA PostgreSQL. Media files and AI provider execution are not connected by this project core.";
      $("prodCloudLogin").hidden = true;
      if (db.cloudProjectId) await loadCloudProject(db.cloudProjectId);
    } catch (error) {
      cloudReady = false;
      if (error.status === 401) {
        setCloudState("SIGN IN REQUIRED · CLOUD LOCKED", "warning");
        $("prodCloudNote").textContent = "Sign in to the TRAMPILLERA Control Room, then return here. Local browser records are not uploaded until you create or select a cloud project.";
      } else {
        setCloudState("DATABASE STATUS UNAVAILABLE", "warning");
        $("prodCloudNote").textContent = error.message + " Local browser records remain available.";
      }
      $("prodCloudLogin").hidden = false;
    }
  }
  $("prodCloudCreate").addEventListener("click", createCloudProject);
  $("prodCloudSave").addEventListener("click", async () => {
    if (!cloudReady) { setCloudState("SIGN IN TO ENABLE CLOUD SAVE", "warning"); return; }
    if (!db.cloudProjectId) { setCloudState("CREATE OR SELECT A CLOUD PROJECT FIRST", "warning"); return; }
    await syncCloudProject();
  });
  $("prodCloudProjects").addEventListener("change", event => loadCloudProject(event.target.value));
  initializeCloud();

  render();
})();