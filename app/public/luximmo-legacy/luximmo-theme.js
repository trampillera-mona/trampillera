(() => {
"use strict";
const KEY="luximmo.platform.workspace.v1";
const button=document.querySelector("[data-lux-theme-toggle]");
if(!button)return;
function read(){try{return JSON.parse(localStorage.getItem(KEY)||"{}")}catch{return {}}}
function paint(theme){document.documentElement.dataset.luxTheme=theme;button.textContent=theme==="night"?"Day mode":"Night mode";button.setAttribute("aria-pressed",String(theme==="night"));}
const initial=read();paint(initial.theme==="night"?"night":"day");
button.addEventListener("click",()=>{const data=read();const next=data.theme==="night"?"day":"night";data.theme=next;try{localStorage.setItem(KEY,JSON.stringify(data));}catch{}paint(next);window.dispatchEvent(new CustomEvent("luximmo:theme-change",{detail:{theme:next}}));});
window.addEventListener("storage",event=>{if(event.key!==KEY)return;const data=read();paint(data.theme==="night"?"night":"day");});
})();