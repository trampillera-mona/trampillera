(() => {
  const $ = (id) => document.getElementById(id);
  const views = ["create","projects","storyboard","worlds","camera","sound","post"];
  const projectDialog = $("projectDialog");
  const aboutDialog = $("aboutDialog");
  const STORAGE = "magolamaq.studio.projects.v1";
  let projects = [];
  let shots = [
    {title:"The world before us",type:"ESTABLISHING SHOT",description:"Introduce the location. Let the environment establish scale, mood and the visual language of the film.",duration:"6 sec"},
    {title:"A detail in the silence",type:"INSERT / CLOSE-UP",description:"A small visual detail carries the emotional weight. Hold the frame and let the audience discover it.",duration:"3 sec"},
    {title:"The journey begins",type:"MOVING SHOT",description:"A deliberate camera movement opens the scene and leads the viewer into the next moment.",duration:"8 sec"}
  ];
  let toastTimer;
  function toast(message) {
    const el = $("toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function safeRead() {
    try { const parsed = JSON.parse(localStorage.getItem(STORAGE) || "[]"); return Array.isArray(parsed) ? parsed : []; }
    catch { return []; }
  }
  function save() {
    try { localStorage.setItem(STORAGE, JSON.stringify(projects)); }
    catch { toast("Browser storage is unavailable. Changes remain in this session."); }
  }
  function switchView(name) {
    if (!views.includes(name)) return;
    document.querySelectorAll(".view").forEach(el => el.classList.toggle("active-view", el.id === "view-" + name));
    document.querySelectorAll(".nav-item[data-view]").forEach(el => el.classList.toggle("active", el.dataset.view === name));
    $("crumbCurrent").textContent = ({create:"Create",projects:"My projects",storyboard:"Storyboard",worlds:"Digital worlds",camera:"Virtual camera",sound:"Sound & stereo",post:"Post-production"})[name];
    $("sidebar").classList.remove("open");
    if (name === "projects") renderProjects();
    if (name === "storyboard") renderShots();
    window.scrollTo({top:0,behavior:"smooth"});
  }
  function projectCard(project) {
    const card = document.createElement("article");
    card.className = "project-card";
    const thumb = document.createElement("div"); thumb.className = "project-thumb";
    const tag = document.createElement("span"); tag.textContent = project.format.toUpperCase(); thumb.append(tag);
    const body = document.createElement("div"); body.className = "project-card-body";
    const title = document.createElement("b"); title.textContent = project.title;
    const date = document.createElement("small"); date.textContent = "CREATED " + new Date(project.created).toLocaleDateString() + (project.note ? " · CAMERA NOTES SAVED" : "");
    const open = document.createElement("button"); open.textContent = "Open storyboard →"; open.addEventListener("click", () => { switchView("storyboard"); toast("Storyboard opened. Add shots to develop the sequence."); });
    body.append(title,date,open); card.append(thumb,body); return card;
  }
  function renderProjects() {
    const recent = $("recentProjects"), all = $("allProjects");
    recent.replaceChildren(); all.replaceChildren();
    $("projectCount").textContent = projects.length + (projects.length === 1 ? " PROJECT" : " PROJECTS");
    if (!projects.length) {
      const empty = document.createElement("div"); empty.className = "empty-project";
      const mark = document.createElement("span"); mark.textContent = "✳";
      const title = document.createElement("b"); title.textContent = "Your next film lives here.";
      const hint = document.createElement("small"); hint.textContent = "Create a project to start building your production.";
      empty.append(mark,title,hint); recent.append(empty);
      const emptyAll = document.createElement("div"); emptyAll.className = "empty-project";
      const allHint = document.createElement("small"); allHint.textContent = "No projects yet. Start with a new production.";
      emptyAll.append(allHint); all.append(emptyAll);
      return;
    }
    projects.slice(0,3).forEach(p => recent.append(projectCard(p)));
    projects.forEach(p => all.append(projectCard(p)));
  }
  function renderShots() {
    const list = $("shotList"); list.replaceChildren();
    $("shotCount").textContent = String(shots.length).padStart(2,"0") + " SHOTS";
    shots.forEach((shot,index) => {
      const card = document.createElement("article"); card.className = "shot-card";
      const thumb = document.createElement("div"); thumb.className = "shot-thumb";
      const shotNo = document.createElement("span"); shotNo.textContent = "SHOT " + String(index+1).padStart(2,"0"); thumb.append(shotNo);
      const copy = document.createElement("div"); copy.className = "shot-copy";
      const type = document.createElement("small"); type.textContent = shot.type;
      const title = document.createElement("h3"); title.textContent = shot.title;
      const desc = document.createElement("p"); desc.textContent = shot.description;
      copy.append(type,title,desc);
      const duration = document.createElement("div"); duration.className = "shot-duration"; duration.textContent = shot.duration;
      const remove = document.createElement("button"); remove.textContent = "Remove"; remove.setAttribute("aria-label","Remove shot " + (index+1));
      remove.addEventListener("click", () => { shots.splice(index,1); renderShots(); toast("Shot removed from this session."); });
      duration.append(remove); card.append(thumb,copy,duration); list.append(card);
    });
    if (!shots.length) { const empty = document.createElement("div"); empty.className="empty-project"; empty.textContent="No shots yet. Add the first moment of your film."; list.append(empty); }
  }
  function openProjectDialog() {
    $("projectTitle").value = "";
    if (typeof projectDialog.showModal === "function") projectDialog.showModal();
    else toast("Project dialog is not supported in this browser.");
    setTimeout(() => $("projectTitle").focus(), 50);
  }
  function createProject(event) {
    event.preventDefault();
    const title = $("projectTitle").value.trim();
    if (!title) { $("projectTitle").focus(); return; }
    projects.unshift({id:Date.now().toString(36),title,format:$("projectFormat").value,created:new Date().toISOString(),note:""});
    save(); projectDialog.close(); renderProjects(); toast("Project created: " + title);
    switchView("storyboard");
  }
  document.querySelectorAll("[data-view]").forEach(el => el.addEventListener("click", () => switchView(el.dataset.view)));
  $("startProject").addEventListener("click", openProjectDialog);
  $("newProject").addEventListener("click", openProjectDialog);
  $("projectForm").addEventListener("submit", createProject);
  $("addShot").addEventListener("click", () => {
    const n = shots.length + 1;
    shots.push({title:"New visual moment",type:"NEW SHOT / " + String(n).padStart(2,"0"),description:"Describe what the audience sees, what changes in the frame and why this moment matters to the story.",duration:"5 sec"});
    renderShots(); toast("New shot added to the sequence.");
  });
  $("mobileMenu").addEventListener("click", () => $("sidebar").classList.toggle("open"));
  $("helpBtn").addEventListener("click", () => aboutDialog.showModal());
  $("saveCamera").addEventListener("click", () => {
    const note = ["Shot: " + $("shotSize").value,"Movement: " + $("cameraMove").value,"Lens: " + $("lens").value].join(" | ");
    if (projects.length) { projects[0].note = note; save(); renderProjects(); toast("Camera notes saved to " + projects[0].title + "."); }
    else toast("Create a project first. Camera notes are ready to be attached to a project.");
  });
  $("sessionDate").textContent = new Date().toLocaleDateString(undefined,{weekday:"long",month:"long",day:"numeric",year:"numeric"});
  projects = safeRead();
  renderProjects();
  renderShots();
  if (location.hash && location.hash === "#projects") switchView("projects");
})();