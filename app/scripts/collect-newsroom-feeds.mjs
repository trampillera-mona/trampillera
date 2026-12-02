import { setTimeout as delay } from "node:timers/promises";

const apiBase = String(process.env.NEWSROOM_API_BASE || "https://trampillera.com").replace(/\/$/, "");
const token = process.env.NEWSROOM_INGEST_TOKEN || "";
if (!token) throw new Error("NEWSROOM_INGEST_TOKEN is required.");

const decode = (value = "") => value
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
  .replace(/<[^>]*>/g, " ")
  .replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/\s+/g, " ").trim();

function tag(xml, name) {
  const re = new RegExp("<(?:[\\w.-]+:)?"+name+"\\b[^>]*>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?"+name+"\\s*>", "i");
  return decode(xml.match(re)?.[1] || "");
}
function inferCountry(value) {
  const text=String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const rules=[["RS",/serbia|belgrade|vranje|nis|leskovac|novi sad|presevo|bujanovac/],["XK",/kosovo|pristina|prishtina|mitrovica|peja|prizren|gjilan/],["BA",/bosnia|herzegovina|sarajevo|banja luka|mostar|tuzla/],["ME",/montenegro|podgorica|niksic|bar, montenegro/],["HR",/croatia|zagreb|split|rijeka|osijek/],["AL",/albania|tirana|durres|shkoder|vlore/],["MK",/north macedonia|skopje|bitola|tetovo|ohrid/],["SI",/slovenia|ljubljana|maribor|koper/],["BG",/bulgaria|sofia|plovdiv|varna/],["RO",/romania|bucharest|cluj|timisoara|iasi/],["GR",/greece|athens|thessaloniki|patras|larissa/],["TR",/turkey|turkiye|istanbul|edirne|kirklareli/]];
  const matches=rules.filter(([,pattern])=>pattern.test(text));
  return matches.length===1?matches[0][0]:"";
}
function classifyCategory(value) {
  const t=String(value||"").toLowerCase();
  const rules=[["aerospace-space",/space|satellite|aerospace|aircraft|aviation/],["maritime-shipbuilding",/naval|maritime|shipyard|shipbuilding|port|adriatic|black sea/],["defence-technology",/defen[cs]e|military|arms|weapon|drone|radar|missile|nato/],["electronics-robotics",/robot|electronics|semiconductor|automation|artificial intelligence|cyber/],["industrial-production",/factory|manufactur|production|industrial|steel|automotive/],["defence-markets-economics",/defence budget|military spending|arms export|defence market/],["energy-infrastructure",/energy|electricity|power plant|gas|oil|pipeline|renewable|railway|highway|infrastructure/],["research-innovation",/research|university|science|innovation|laboratory/],["supply-chains",/supply chain|logistics|freight|export|import|trade corridor/]];
  return rules.find(([,pattern])=>pattern.test(t))?.[0]||"international-events";
}
function regionTag(country) { return ({RS:"serbia",XK:"kosovo-metohija",BA:"bosnia-and-herzegovina",ME:"montenegro",HR:"croatia",AL:"albania",MK:"north-macedonia",SI:"slovenia",BG:"bulgaria",RO:"romania",GR:"greece",TR:"turkey",WB:"western-balkans",INT:"international"})[country]||"western-balkans"; }
function regionName(country) { return ({RS:"Serbia",XK:"Kosovo and Metohija",BA:"Bosnia and Herzegovina",ME:"Montenegro",HR:"Croatia",AL:"Albania",MK:"North Macedonia",SI:"Slovenia",BG:"Bulgaria",RO:"Romania",GR:"Greece",TR:"European Turkey",WB:"Western Balkans",INT:"International"})[country]||"Western Balkans"; }
function parseFeed(xml, fallbackCountry="WB") {
  const entries = [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(m => m[2]);
  return entries.slice(0, 30).map(entry => {
    const title=tag(entry,"title");
    const linkTag=entry.match(/<link\b([^>]*)\/?\s*>/i);
    const href=linkTag?.[1]?.match(/href=["']([^"']+)["']/i)?.[1] || "";
    const link=tag(entry,"link") || href;
    const summary=tag(entry,"description") || tag(entry,"summary") || tag(entry,"content");
    const pub=tag(entry,"pubDate") || tag(entry,"published") || tag(entry,"updated") || tag(entry,"date");
    const guid=tag(entry,"guid") || tag(entry,"id") || link;
    const image=entry.match(/<enclosure\b[^>]*url=["']([^"']+)["']/i)?.[1] ||
      entry.match(/<media:content\b[^>]*url=["']([^"']+)["']/i)?.[1] ||
      entry.match(/<media:thumbnail\b[^>]*url=["']([^"']+)["']/i)?.[1] || "";
    return { externalId:guid, title, originalUrl:link, summary:summary.slice(0,700), publishedAt:pub, imageUrl:image, countryCode:(fallbackCountry==="WB"?inferCountry(title+" "+summary):"")||fallbackCountry, regionName:regionName((fallbackCountry==="WB"?inferCountry(title+" "+summary):"")||fallbackCountry), category:classifyCategory(title+" "+summary), regionTags:[regionTag((fallbackCountry==="WB"?inferCountry(title+" "+summary):"")||fallbackCountry)] };
  }).filter(x => x.title && /^https:\/\//i.test(x.originalUrl));
}

async function request(path, options={}) {
  const response=await fetch(apiBase+path,{...options,headers:{authorization:"Bearer "+token,"content-type":"application/json",origin:"https://trampillera.com",...(options.headers||{})}});
  if(!response.ok) throw new Error("Newsroom API "+response.status+": "+(await response.text()).slice(0,300));
  return response.json();
}

const {items:sources=[]}=await request("/api/internal/newsroom/sources");
let fetched=0, stored=0, failed=0;
for(const source of sources) {
  try {
    const response=await fetch(source.feed_url,{headers:{"user-agent":"TRAMPILLERA-Newsroom-FeedMonitor/1.0 (+https://trampillera.com)","accept":"application/rss+xml, application/atom+xml, application/xml, text/xml"}});
    if(!response.ok) throw new Error("Feed HTTP "+response.status);
    const xml=await response.text();
    if(xml.length>2_000_000) throw new Error("Feed exceeds 2 MB safety limit");
    const items=parseFeed(xml,source.country_code);
    fetched+=items.length;
    if(items.length) {
      const result=await request("/api/internal/newsroom/ingest",{method:"POST",body:JSON.stringify({sourceKey:source.source_key,items})});
      stored+=result.inserted||0;
    }
    await delay(150);
  } catch(error) {
    failed++;
    console.error(JSON.stringify({source:source.source_key,error:error.message}));
  }
}
console.log(JSON.stringify({sources:sources.length,fetched,stored,failed,publication:"UNVERIFIED_DRAFT_ONLY"}));
if(failed===sources.length && sources.length) process.exitCode=1;
