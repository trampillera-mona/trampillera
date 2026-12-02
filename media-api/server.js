import http from "node:http";
import dns from "node:dns/promises";
import net from "node:net";
import crypto from "node:crypto";

const PORT = Number(process.env.PORT || 8080);
const VERSION = "3.6.1-feedbridge";
const DEFAULT_FEEDS = [
  {name:"BBC World",url:"https://feeds.bbci.co.uk/news/world/rss.xml",category:"world"},
  {name:"BBC Technology",url:"https://feeds.bbci.co.uk/news/technology/rss.xml",category:"technology"},
  {name:"The Guardian World",url:"https://www.theguardian.com/world/rss",category:"world"},
  {name:"Sky News",url:"https://feeds.skynews.com/feeds/rss/home.xml",category:"world"},
  {name:"ScienceDaily",url:"https://www.sciencedaily.com/rss/top/science.xml",category:"science"}
];
const json = (v,d) => { try { return v ? JSON.parse(v) : d; } catch { return d; } };
const feeds = json(process.env.FEEDS_JSON, DEFAULT_FEEDS);
const hosts = new Set((process.env.ALLOWED_FEED_HOSTS || "feeds.bbci.co.uk,www.theguardian.com,feeds.skynews.com,www.sciencedaily.com").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean));
const origins = new Set((process.env.ALLOWED_ORIGINS || "https://trampillera-capital.onrender.com,https://trampillera-media-framework.onrender.com").split(",").map(x=>x.trim()).filter(Boolean));
const cache = new Map(), hits = new Map();
const clean = (s,n=500)=>String(s||"").replace(/[\u0000-\u001f]/g," ").replace(/\s+/g," ").trim().slice(0,n);
function decode(s=""){return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'");}
function tag(xml,name){const m=xml.match(new RegExp("<"+name.replace(":","\\:")+"(?:\\s[^>]*)?>([\\s\\S]*?)</"+name+">","i"));return m?decode(m[1]):"";}
function parseFeed(xml,source){
 const blocks=[...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)].map(x=>x[1]);
 const rows=blocks.length?blocks:[...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)].map(x=>x[1]);
 return rows.slice(0,30).map((item,i)=>{
  const lm=item.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?\s*>/i);
  const image=item.match(/<(?:media:content|enclosure)[^>]+url=["']([^"']+)["']/i);
  const link=tag(item,"link")||(lm&&lm[1])||"";
  return {id:crypto.createHash("sha1").update(source.url+"|"+link+"|"+i).digest("hex"),title:clean(tag(item,"title")||"Untitled dispatch",260),description:clean(tag(item,"description")||tag(item,"summary")||tag(item,"content"),420),link,pubDate:tag(item,"pubDate")||tag(item,"published")||tag(item,"updated")||tag(item,"dc:date"),thumbnail:image?image[1]:"",source:source.name,category:source.category||"world",attribution:source.name,verificationState:"UNVERIFIED"};
 }).filter(x=>x.title&&/^https?:\/\//i.test(x.link));
}
function privateIp(ip){
 if(net.isIPv4(ip)){const [a,b]=ip.split(".").map(Number);return a===10||a===127||a===0||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||a>=224;}
 if(net.isIPv6(ip))return ip==="::1"||ip.startsWith("fc")||ip.startsWith("fd")||ip.startsWith("fe80:")||ip==="::";
 return true;
}
async function fetchFeed(raw,source){
 let u;try{u=new URL(raw);}catch{throw Object.assign(new Error("invalid_feed_url"),{status:400});}
 if(u.protocol!=="https:"||(u.port&&u.port!=="443")||u.username||u.password)throw Object.assign(new Error("unsupported_feed_url"),{status:400});
 if(!hosts.has(u.hostname.toLowerCase())||net.isIP(u.hostname))throw Object.assign(new Error("feed_host_not_allowlisted"),{status:403});
 const dnsRows=await dns.lookup(u.hostname,{all:true,verbatim:true});
 if(!dnsRows.length||dnsRows.some(x=>privateIp(x.address)))throw Object.assign(new Error("unsafe_feed_destination"),{status:403});
 const old=cache.get(u.href);if(old&&Date.now()-old.at<90000)return old.items;
 let response;try{response=await fetch(u,{redirect:"error",signal:AbortSignal.timeout(9000),headers:{"User-Agent":"TRAMPILLERA-MEDIA-FeedBridge/3.6","Accept":"application/rss+xml, application/atom+xml, application/xml, text/xml"}});}catch(e){throw Object.assign(new Error(e.name==="TimeoutError"?"feed_timeout":"feed_unavailable"),{status:502});}
 if(!response.ok)throw Object.assign(new Error("feed_http_"+response.status),{status:502});
 if(Number(response.headers.get("content-length")||0)>2000000)throw Object.assign(new Error("feed_too_large"),{status:413});
 const xml=await response.text();if(Buffer.byteLength(xml)>2000000)throw Object.assign(new Error("feed_too_large"),{status:413});
 const items=parseFeed(xml,{...source,url:u.href});cache.set(u.href,{at:Date.now(),items});return items;
}
function send(res,status,data){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"strict-origin-when-cross-origin"});res.end(JSON.stringify(data));}
function rateAllowed(req){const k=req.socket.remoteAddress||"unknown",now=Date.now(),v=hits.get(k)||{start:now,count:0};if(now-v.start>60000){v.start=now;v.count=0;}v.count++;hits.set(k,v);if(hits.size>4000)for(const [key,val] of hits)if(now-val.start>60000)hits.delete(key);return v.count<=90;}
const server=http.createServer(async(req,res)=>{
 const origin=req.headers.origin;
 if(origin&&!origins.has(origin))return send(res,403,{error:"origin_not_allowed"});
 if(origin){res.setHeader("Access-Control-Allow-Origin",origin);res.setHeader("Vary","Origin");}
 res.setHeader("Access-Control-Allow-Methods","GET,HEAD,OPTIONS");res.setHeader("Access-Control-Allow-Headers","Accept,Content-Type");
 if(req.method==="OPTIONS"){res.writeHead(204);return res.end();}
 if(req.method!=="GET"&&req.method!=="HEAD")return send(res,405,{error:"method_not_allowed"});
 if(!rateAllowed(req))return send(res,429,{error:"rate_limit_exceeded"});
 const url=new URL(req.url,"http://localhost");
 try{
  if(url.pathname==="/api/health")return send(res,200,{status:"ok",service:"TRAMPILLERA MEDIA FeedBridge",version:VERSION,feedsConfigured:feeds.length,timestamp:new Date().toISOString()});
  if(url.pathname==="/api/config")return send(res,200,{brand:"TRAMPILLERA MEDIA",version:VERSION,feeds:feeds.map(({name,category})=>({name,category}))});
  if(url.pathname==="/api/feed"){const f=feeds.find(x=>x.url===url.searchParams.get("url"));if(!f)return send(res,403,{error:"feed_not_configured"});const items=await fetchFeed(f.url,f);return send(res,200,{items,source:f.name,fetchedAt:new Date().toISOString()});}
  if(url.pathname==="/api/articles"||url.pathname==="/api/feeds/aggregate"){
   const category=(url.searchParams.get("category")||"all").toLowerCase(),selected=feeds.filter(f=>category==="all"||f.category===category);
   const results=await Promise.allSettled(selected.map(async f=>({feed:f,items:await fetchFeed(f.url,f)})));
   const items=results.filter(x=>x.status==="fulfilled").flatMap(x=>x.value.items);
   const sources=results.map((x,i)=>x.status==="fulfilled"?{name:x.value.feed.name,category:x.value.feed.category,status:"CONNECTED",count:x.value.items.length}:{name:selected[i]?.name||"Unknown",status:"UNAVAILABLE",error:x.reason?.message||"feed_unavailable"});
   const unique=[...new Map(items.map(x=>[x.link,x])).values()].sort((a,b)=>Date.parse(b.pubDate||0)-Date.parse(a.pubDate||0)).slice(0,50);
   return send(res,200,{brand:"TRAMPILLERA MEDIA",state:unique.length?"LIVE":"NO_ITEMS",generatedAt:new Date().toISOString(),items:unique,sources,total:unique.length,note:"Feed ingestion is not editorial verification. Items remain UNVERIFIED until reviewed by an editor."});
  }
  return send(res,404,{error:"not_found"});
 }catch(e){return send(res,e.status||502,{error:e.message||"feed_unavailable"});}
});
server.listen(PORT,"0.0.0.0",()=>console.log("TRAMPILLERA MEDIA FeedBridge "+VERSION+" listening on "+PORT));
