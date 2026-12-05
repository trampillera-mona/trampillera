const divisions = [
  ["01","MOROZ MOTORS","Polar mobility, tracked transport and specialist vehicles.","Mobility"],
  ["02","MOROZ CRUISES","Expedition vessels and northern sea journeys.","Marine"],
  ["03","MOROZ EXPEDITIONS","Field operations, expedition planning and remote support.","Exploration"],
  ["04","MOROZ CONSTRUCTION","Infrastructure delivery for demanding climates.","Infrastructure"],
  ["05","MOROZ MODULAR","Modular buildings, camps and rapid-deployment facilities.","Shelter"],
  ["06","MOROZ GEAR","Protective clothing and specialist field equipment.","Equipment"],
  ["07","MOROZ MACHINERY","Industrial, utility and maintenance machinery.","Machinery"],
  ["08","MOROZ PROPERTY","Remote property and development intelligence.","Property"],
  ["09","MOROZ LOGISTICS","Cargo coordination and remote supply-chain planning.","Logistics"],
  ["10","MOROZ ENERGY","Resilient energy systems and off-grid concepts.","Energy"]
];
const agents = [
  ["GG-01","Research Agent","Collects and organises public reference material.","RAG / research"],
  ["GG-02","Workflow Agent","Evaluates a sample n8n-style workflow.","Workflow"],
  ["GG-03","Voice Agent","Tests a text-based voice-assistant scenario.","Voice"],
  ["GG-04","Routing Agent","Simulates delegation between specialist agents.","Multi-agent"],
  ["GG-05","Integration Agent","Checks a proposed API contract and permission scope.","API"]
];
const grid = document.getElementById("division-grid");
grid.innerHTML = divisions.map(([n,name,desc,tag]) => `<article class="division"><div><div class="num">${n} / ${tag.toUpperCase()}</div><h3>${name}</h3><p>${desc}</p></div><a href="#contact" data-division="${name}">Explore division ↗</a></article>`).join("");
document.getElementById("agent-grid").innerHTML = agents.map(([id,name,desc,tag]) => `<article class="agent"><small>${id} · ${tag.toUpperCase()}</small><h4>${name}</h4><p>${desc}</p><small>STATUS: SIMULATION ONLY</small><button class="btn" data-test-agent="${id}">Run sample test</button></article>`).join("");

function scrollToId(id){document.getElementById(id)?.scrollIntoView({behavior:"smooth",block:"start"});document.querySelectorAll(".navlinks button").forEach(b=>b.classList.toggle("active",b.dataset.scroll===id));}
document.querySelectorAll("[data-scroll]").forEach(b=>b.addEventListener("click",()=>scrollToId(b.dataset.scroll)));
document.querySelectorAll("[data-division]").forEach(a=>a.addEventListener("click",()=>{const t=document.querySelector('#contact textarea');if(t)t.value=`I'm interested in ${a.dataset.division}. Please help me outline the requirements.`;}));

const drawer=document.createElement("div");
drawer.className="drawer";
drawer.id="jarviser-drawer";
drawer.innerHTML=`<section class="assistant" role="dialog" aria-modal="true" aria-label="JARVISER assistant"><header class="assistant-head"><div><small>MOROZ GROUP · CENTRAL OPERATOR</small><h3>JARVISER</h3></div><button class="btn" id="close-ai" aria-label="Close assistant">Close ×</button></header><div class="chatlog" id="chatlog"><div class="bubble">Hello. I am JARVISER, the MOROZ GROUP interface assistant. I can help route your question to a division and prepare an initial brief. I will distinguish concept information from verified operational facts.</div><div class="bubble system">PUBLIC AI ROUTE · REQUESTS ARE SENT TO THE TRAMPILLERA JARVISER API</div></div><form class="chatform" id="jarviser-form"><textarea id="jarviser-input" maxlength="1600" placeholder="Ask about a division, region, project or capability…" required></textarea><div class="row"><small id="chat-status">Ready · no external agent is connected</small><button class="btn primary" type="submit" id="send-chat">Send request ↗</button></div></form></section>`;
document.body.appendChild(drawer);
const chatlog=drawer.querySelector("#chatlog"),chatForm=drawer.querySelector("#jarviser-form"),chatInput=drawer.querySelector("#jarviser-input"),chatStatus=drawer.querySelector("#chat-status");
let history=[];
function openAssistant(prefill=""){drawer.classList.add("open");if(prefill)chatInput.value=prefill;setTimeout(()=>chatInput.focus(),50);}
function closeAssistant(){drawer.classList.remove("open");}
document.getElementById("open-ai").addEventListener("click",()=>openAssistant());
document.getElementById("hero-ai").addEventListener("click",()=>openAssistant("Help me identify the right MOROZ GROUP division for my project."));
document.getElementById("contact-ai").addEventListener("click",()=>openAssistant("Help me prepare an initial project brief for MOROZ GROUP."));
drawer.querySelector("#close-ai").addEventListener("click",closeAssistant);
drawer.addEventListener("click",e=>{if(e.target===drawer)closeAssistant();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeAssistant();});
function addBubble(text,kind=""){const el=document.createElement("div");el.className="bubble "+kind;el.textContent=text;chatlog.appendChild(el);chatlog.scrollTop=chatlog.scrollHeight;return el;}
chatForm.addEventListener("submit",async e=>{
 e.preventDefault();const message=chatInput.value.trim();if(!message)return;
 addBubble(message,"user");history.push({role:"user",content:message});chatInput.value="";chatStatus.textContent="Routing through JARVISER…";const send=drawer.querySelector("#send-chat");send.disabled=true;
 try{
  const response=await fetch("/api/ai/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,messages:history,domain:"MOROZ_GROUP"})});
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||"JARVISER request failed ("+response.status+").");
  const reply=String(data.reply||"No reply was returned.");history.push({role:"assistant",content:reply});addBubble(reply);
  chatStatus.textContent=(data.route||"JARVISER_CORE")+(data.provider?" · "+data.provider:"")+" · response received";
 }catch(err){addBubble("JARVISER could not complete this request. "+err.message+"\n\nNo successful response was recorded. You can retry when the public AI route is available.","system");chatStatus.textContent="Route unavailable · no response verified";}
 finally{send.disabled=false;chatInput.focus();}
});

const labLog=document.getElementById("lab-log");
function stamp(){return new Date().toISOString();}
document.getElementById("agent-grid").addEventListener("click",e=>{
 const button=e.target.closest("[data-test-agent]");if(!button)return;
 const agent=agents.find(a=>a[0]===button.dataset.testAgent);if(!agent)return;
 button.disabled=true;button.textContent="Running…";
 const lines=[`[${stamp()}] TEST STARTED · ${agent[0]} / ${agent[1]}`,"[MODE] LOCAL SCENARIO SIMULATION","[INPUT] Synthetic test payload; no external endpoint contacted.","[CHECK] Scenario definition loaded.","[CHECK] Permission boundary: read-only demonstration.","[RESULT] Scenario logic completed locally.","[STATUS] SIMULATION_ONLY — external integration NOT VERIFIED."];
 labLog.textContent=lines.join("\n");
 setTimeout(()=>{button.disabled=false;button.textContent="Run sample test";},350);
});

document.getElementById("contact-form").addEventListener("submit",e=>{
 e.preventDefault();const data=new FormData(e.currentTarget);const draft=[`MOROZ GROUP — ENQUIRY DRAFT`,`Name: ${data.get("name")}`,`Email: ${data.get("email")}`,`Message: ${data.get("message")}`].join("\n");
 const note=document.getElementById("form-note");
 if(navigator.clipboard?.writeText){navigator.clipboard.writeText(draft).then(()=>note.textContent="Draft copied to clipboard. It has not been sent.",()=>note.textContent="Draft prepared locally. It has not been sent.");}
 else note.textContent="Draft prepared locally. It has not been sent.";
});
