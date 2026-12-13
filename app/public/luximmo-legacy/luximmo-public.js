(() => {
"use strict";
const form=document.getElementById("public-search");
if(form){
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const params=new URLSearchParams();
    for(const key of ["location","intent","type","budget","area"]){
      const value=String(document.getElementById(key)?.value||"").trim();
      if(value)params.set(key,value);
    }
    const query=params.toString();
    window.open("/luximmo-legacy/discover.html"+(query?"?"+query:""),"_blank","noopener");
  });
}
const menu=document.getElementById("menu-toggle");
const mobile=document.getElementById("mobile-nav");
if(menu&&mobile){
  menu.addEventListener("click",()=>{
    const open=mobile.classList.toggle("open");
    menu.setAttribute("aria-expanded",String(open));
    menu.setAttribute("aria-label",open?"Close navigation":"Open navigation");
    menu.textContent=open?"×":"☰";
  });
  mobile.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{
    mobile.classList.remove("open");
    menu.setAttribute("aria-expanded","false");
    menu.textContent="☰";
  }));
}
const year=document.getElementById("year");
if(year)year.textContent=new Date().getFullYear();
})();