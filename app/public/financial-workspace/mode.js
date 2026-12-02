(() => {
"use strict";
const MODE_KEY="trampillera-finance-operating-mode-v1";
const mode=()=>{try{return localStorage.getItem(MODE_KEY)==="REAL"?"REAL":"DEMO"}catch(_){return "DEMO"}};
window.TRAMPILLERA_FINANCIAL_MODE=mode;
window.TRAMPILLERA_FINANCIAL_STORAGE_KEY=key=>mode().toLowerCase()+"::"+key;
const css=document.createElement("style");
css.textContent=".mode-switch{display:flex;gap:5px;border:1px solid var(--line);border-radius:9px;padding:4px;background:#09131e}.mode-switch button{border:1px solid transparent;border-radius:6px;padding:8px 12px;background:transparent;color:var(--muted);font:10px ui-monospace,monospace;cursor:pointer}.mode-switch button[aria-pressed=true][data-mode=DEMO]{background:#352718;border-color:#8a6135;color:#f0c27b}.mode-switch button[aria-pressed=true][data-mode=REAL]{background:#123126;border-color:#39785e;color:#8ce0b6}.mode-state{font:9px ui-monospace,monospace;color:var(--muted)}";
document.head.append(css);
const toolbar=document.querySelector(".toolbar");
if(toolbar){const group=document.createElement("div");group.className="mode-switch";group.setAttribute("role","group");group.setAttribute("aria-label","Operating data mode");group.innerHTML='<button type="button" data-mode="REAL">REAL</button><button type="button" data-mode="DEMO">DEMO</button>';const label=document.createElement("span");label.className="mode-state";toolbar.prepend(group);toolbar.append(label);
function render(){const m=mode();group.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===m)));label.textContent=m==="REAL"?"REAL · READ-ONLY · NO VERIFIED CONNECTORS":"DEMO · ISOLATED TEST DATA";const ro=document.getElementById("readonlyToggle");if(ro&&m==="REAL"){ro.textContent="FORCED ON";ro.disabled=true}}
group.addEventListener("click",e=>{const b=e.target.closest("[data-mode]");if(!b||b.dataset.mode===mode())return;try{localStorage.setItem(MODE_KEY,b.dataset.mode);if(b.dataset.mode==="REAL")localStorage.setItem("real::trampillera-finance-readonly-v1","true")}catch(_){}window.dispatchEvent(new CustomEvent("trampillera:finance-mode-change",{detail:{mode:b.dataset.mode}}));render()});
window.addEventListener("storage",render);render();}
})();