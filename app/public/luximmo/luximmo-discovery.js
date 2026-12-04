(() => {
"use strict";
const form=document.getElementById("discovery-form");
if(!form)return;
const params=new URLSearchParams(location.search);
for(const key of ["location","intent","type","budget","area","region"]){
  const field=form.elements.namedItem(key);
  if(field&&params.has(key))field.value=params.get(key);
}
const status=document.getElementById("criteria-status");
const savedKey="luximmo.saved-searches.local.v1";
const collect=()=>Object.fromEntries(new FormData(form));
form.addEventListener("submit",event=>{
  event.preventDefault();
  const data=Object.fromEntries(new FormData(form));
  const active=Object.entries(data).filter(([key,value])=>String(value).trim()&&!(key==="type"&&value==="ALL"));
  status.textContent=active.length?active.length+" search criteria applied locally. Live inventory is not connected.":"No filters selected. Live inventory is not connected.";
  const title=document.getElementById("state-title");
  const copy=document.getElementById("state-copy");
  title.textContent=active.length?"Your search criteria are prepared.":"Your discovery space is ready.";
  copy.textContent=active.length?"Your selected criteria are visible in this browser only. No listings were returned because a live property inventory is not connected. You can open a professional workspace to discuss your requirements.":"There are no live listings to display in this release. LUXIMMO will not invent properties, prices, availability or verification statuses.";
  const url=new URL(location.href);for(const [key,value] of Object.entries(data)){if(String(value).trim())url.searchParams.set(key,value);else url.searchParams.delete(key);}history.replaceState(null,"",url);
});
document.getElementById("save-search")?.addEventListener("click",()=>{const item={id:Date.now(),criteria:collect()};let saved=[];try{saved=JSON.parse(localStorage.getItem(savedKey)||"[]");if(!Array.isArray(saved))saved=[];}catch{}saved.unshift(item);localStorage.setItem(savedKey,JSON.stringify(saved.slice(0,30)));status.textContent="Search saved on this device. Open My Space to review it.";});
form.addEventListener("reset",()=>{setTimeout(()=>{status.textContent="Filters reset. Live inventory is not connected.";},0);});
})();