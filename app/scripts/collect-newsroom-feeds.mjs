import { setTimeout as delay } from "node:timers/promises";
import { inferNewsCountry, isInternationalFeedItem, buildLocalRelevance, extractNewsImage, isPublisherArticleUrl } from "../newsroom.js";
import { visualSearchTerms, selectCommonsImage } from "../newsroom-visuals.js";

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
function classifyCategory(value) {
  const t=String(value||"").toLowerCase();
  const localRules=[
    ["tourism-travel",/touris|visitor|hotel|resort|beach|heritage site|museum|cruise|ferry|airport|travel advisory/],
    ["business-economy",/business|economy|investment|company|market|trade|small business|jobs|employment|startup/],
    ["culture-heritage",/culture|heritage|peranakan|baba nyonya|songket|batik|museum|festival|traditional art/],
    ["food-lifestyle",/food|restaurant|cuisine|hawker|street food|recipe|lifestyle/],
    ["events-entertainment",/event|concert|exhibition|performance|sports|entertainment|celebration/],
    ["education-science",/education|school|university|research|science|student|scholarship/],
    ["environment-weather",/environment|weather|flood|storm|coast|pollution|conservation|climate/],
    ["transport-infrastructure",/traffic|transport|road|rail|port|infrastructure|bus|ferry|construction/],
    ["community",/community|residents|municipal|council|public service|neighbourhood|neighborhood/],
    ["local-news",/police|fire|court|health|hospital|government|council|local news/]
  ];
  const local=localRules.find(([,pattern])=>pattern.test(t));
  if(local)return local[0];
  const rules=[["aerospace-space",/space|satellite|aerospace|aircraft|aviation/],["maritime-shipbuilding",/naval|maritime|shipyard|shipbuilding|port|adriatic|black sea/],["defence-technology",/defen[cs]e|military|arms|weapon|drone|radar|missile|nato/],["electronics-robotics",/robot|electronics|semiconductor|automation|artificial intelligence|cyber/],["industrial-production",/factory|manufactur|production|industrial|steel|automotive/],["defence-markets-economics",/defence budget|military spending|arms export|defence market/],["energy-infrastructure",/energy|electricity|power plant|gas|oil|pipeline|renewable|railway|highway|infrastructure/],["research-innovation",/research|university|science|innovation|laboratory/],["supply-chains",/supply chain|logistics|freight|export|import|trade corridor/]];
  return rules.find(([,pattern])=>pattern.test(t))?.[0]||"international-events";
}
function regionTag(country) { return ({MY:"melaka",SG:"singapore",ID:"indonesia",BN:"brunei",TH:"thailand",VN:"vietnam",PH:"philippines",KH:"cambodia",LA:"laos",MM:"myanmar",SEA:"southeast-asia",RS:"serbia",XK:"kosovo-metohija",BA:"bosnia-and-herzegovina",ME:"montenegro",HR:"croatia",AL:"albania",MK:"north-macedonia",SI:"slovenia",BG:"bulgaria",RO:"romania",GR:"greece",TR:"turkey",WB:"western-balkans",INT:"international"})[country]||"western-balkans"; }
function regionName(country) { return ({MY:"Malaysia",SG:"Singapore",ID:"Indonesia",BN:"Brunei",TH:"Thailand",VN:"Vietnam",PH:"Philippines",KH:"Cambodia",LA:"Laos",MM:"Myanmar",SEA:"Southeast Asia",RS:"Serbia",XK:"Kosovo and Metohija",BA:"Bosnia and Herzegovina",ME:"Montenegro",HR:"Croatia",AL:"Albania",MK:"North Macedonia",SI:"Slovenia",BG:"Bulgaria",RO:"Romania",GR:"Greece",TR:"European Turkey",WB:"Western Balkans",INT:"International"})[country]||"Unclassified region"; }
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
    const countryCode=isInternationalFeedItem(title,summary,link)?"INT":inferNewsCountry(title+" "+summary,fallbackCountry);
    const audienceMode=countryCode==="WB"?"REGIONAL_CONTEXT":(["INT"].includes(countryCode)?"INTERNATIONAL_CONTEXT":"LOCAL_IMPACT");
    return { externalId:guid, title, originalUrl:link, summary:summary.slice(0,700), publishedAt:pub, imageUrl:image,
      imageOrigin:image?"PUBLISHER_IMAGE":"UNKNOWN",imageCredit:image?"Publisher-provided feed image":"",
      imageLicense:image?"Rights review required":"",imageSourceUrl:image?link:"",
      countryCode, regionName:regionName(countryCode), category:classifyCategory(title+" "+summary), regionTags:[regionTag(countryCode)], localRelevance:buildLocalRelevance(audienceMode) };
  }).filter(x => x.title && /^https:\/\//i.test(x.originalUrl));
}

async function lookupArticleImage(articleUrl, publisherUrl) {
  if (!isPublisherArticleUrl(articleUrl, publisherUrl)) return "";
  try {
    const response = await fetch(articleUrl, {
      redirect: "follow",
      signal: AbortSignal.timeout(5000),
      headers: { "user-agent":"TRAMPILLERA-Newsroom-ImageMetadata/1.0 (+https://trampillera.com)", "accept":"text/html" }
    });
    if (!response.ok || !String(response.headers.get("content-type") || "").includes("text/html")) return "";
    if (response.url && !isPublisherArticleUrl(response.url, publisherUrl)) return "";
    const length = Number(response.headers.get("content-length") || 0);
    if (length > 1_000_000) return "";
    const html = await response.text();
    if (html.length > 1_000_000) return "";
    return extractNewsImage(html, response.url || articleUrl);
  } catch {
    return "";
  }
}

async function lookupCommonsImage(title,category) {
  try {
    const url=new URL("https://commons.wikimedia.org/w/api.php");
    url.search=new URLSearchParams({
      action:"query",generator:"search",gsrsearch:visualSearchTerms(title,category),
      gsrnamespace:"6",gsrlimit:"8",prop:"imageinfo",iiprop:"url|extmetadata",
      iiurlwidth:"1200",format:"json",formatversion:"2"
    }).toString();
    const response=await fetch(url,{signal:AbortSignal.timeout(7000),headers:{
      "user-agent":"TRAMPILLERA-Media-Newsroom/1.0 (https://trampillera.com; editorial image discovery)",
      "accept":"application/json"
    }});
    if(!response.ok)return null;
    const data=await response.json();
    const selected=selectCommonsImage(data.query?.pages||[],title);
    return selected?{imageUrl:selected.imageUrl,imageOrigin:"NETWORK_REFERENCE",
      imageCredit:selected.credit,imageLicense:selected.license,imageSourceUrl:selected.sourceUrl}:null;
  } catch { return null; }
}

async function request(path, options={}) {
  const response=await fetch(apiBase+path,{...options,headers:{authorization:"Bearer "+token,"content-type":"application/json",origin:new URL(apiBase).origin,...(options.headers||{})}});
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
    const imageCandidates=items.filter(item=>!item.imageUrl).slice(0,8);
    const imageLookups=imageCandidates.length;
    let publisherImages=0,networkReferences=0;
    for (let offset=0;offset<imageCandidates.length;offset+=2) {
      const batch=imageCandidates.slice(offset,offset+2);
      await Promise.all(batch.map(async item=>{
        const publisherImage=await lookupArticleImage(item.originalUrl,source.publisher_url);
        if(publisherImage){item.imageUrl=publisherImage;item.imageOrigin="PUBLISHER_IMAGE";item.imageCredit="Publisher-provided article image";item.imageLicense="Rights review required";item.imageSourceUrl=item.originalUrl;publisherImages++;return;}
        const reference=await lookupCommonsImage(item.title,item.category);
        if(reference){Object.assign(item,reference);networkReferences++;}
      }));
    }
    const imagesResolved=publisherImages+networkReferences;
    if(items.length) {
      const result=await request("/api/internal/newsroom/ingest",{method:"POST",body:JSON.stringify({sourceKey:source.source_key,items})});
      stored+=result.inserted||0;
      console.log(JSON.stringify({source:source.source_key,imageLookups,publisherImages,networkReferences,generatedFallbacks:items.filter(item=>!item.imageUrl).length,imagesResolved,itemsWithImages:items.filter(item=>Boolean(item.imageUrl)).length}));
    }
    await delay(150);
  } catch(error) {
    failed++;
    console.error(JSON.stringify({source:source.source_key,error:error.message}));
  }
}
console.log(JSON.stringify({sources:sources.length,fetched,stored,failed,publication:"UNVERIFIED_DRAFT_ONLY"}));
if(failed===sources.length && sources.length) process.exitCode=1;


// FeedBridge donor adapter: reuses the registered Shared Newsroom source identities.
// Intake remains private UNVERIFIED/DRAFT material; this never grants publication rights.
const FEEDBRIDGE_API_BASE = String(
  process.env.FEEDBRIDGE_API_BASE || "https://trampillera-media-feedbridge.onrender.com"
).replace(/\/+$/, "");
const FEEDBRIDGE_SOURCE_KEYS = new Map([
  ["bbc world", "bbc-world"],
  ["bbc technology", "bbc-tech"],
  ["the guardian world", "guardian-world"],
  ["sky news", "sky-news"],
  ["sciencedaily", "science-daily"]
]);

async function collectFeedBridge() {
  const sourceByKey = new Map(sources.map(source => [source.source_key, source]));
  const groups = new Map();
  let fetchedFromBridge = 0;
  let skipped = 0;
  let storedFromBridge = 0;
  let failedGroups = 0;

  try {
    const bridgeUrl = new URL("/api/articles", FEEDBRIDGE_API_BASE);
    if (bridgeUrl.protocol !== "https:") throw new Error("FeedBridge endpoint must use HTTPS");
    const response = await fetch(bridgeUrl, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(60000)
    });
    if (!response.ok) throw new Error("FeedBridge HTTP " + response.status);
    const payload = await response.json();
    const connectedNames = new Set(
      (Array.isArray(payload.sources) ? payload.sources : [])
        .filter(source => source.status === "CONNECTED")
        .map(source => String(source.name || "").trim().toLowerCase())
    );

    for (const item of (Array.isArray(payload.items) ? payload.items : []).slice(0, 150)) {
      fetchedFromBridge++;
      const sourceName = String(item?.source || "").trim().toLowerCase();
      const sourceKey = FEEDBRIDGE_SOURCE_KEYS.get(sourceName);
      const source = sourceKey ? sourceByKey.get(sourceKey) : null;
      const originalUrl = String(item?.link || "").trim();
      if (!source || !connectedNames.has(sourceName) ||
          !isPublisherArticleUrl(originalUrl, source.publisher_url)) {
        skipped++;
        continue;
      }

      const title = String(item?.title || "").trim().slice(0, 500);
      if (!title) { skipped++; continue; }
      const summary = String(item?.description || "").trim().slice(0, 700);
      const countryCode = inferNewsCountry(title + " " + summary, source.country_code || "INT");
      const audienceMode = countryCode === "WB"
        ? "REGIONAL_CONTEXT"
        : countryCode === "INT" ? "INTERNATIONAL_CONTEXT" : "LOCAL_IMPACT";
      const thumbnail = String(item?.thumbnail || "").trim();
      const normalized = {
        externalId: String(item?.id || originalUrl).slice(0, 2048),
        title,
        originalUrl,
        summary,
        publishedAt: item?.pubDate || "",
        imageUrl: thumbnail,
        imageOrigin: thumbnail ? "PUBLISHER_IMAGE" : "UNKNOWN",
        imageCredit: thumbnail ? String(item?.attribution || item?.source || "Publisher-provided feed image") : "",
        imageLicense: thumbnail ? "Rights review required" : "",
        imageSourceUrl: thumbnail ? originalUrl : "",
        countryCode,
        regionName: regionName(countryCode),
        category: classifyCategory(title + " " + summary + " " + String(item?.category || "")),
        regionTags: [regionTag(countryCode)],
        localRelevance: buildLocalRelevance(audienceMode)
      };
      if (!groups.has(sourceKey)) groups.set(sourceKey, []);
      groups.get(sourceKey).push(normalized);
    }

    for (const [sourceKey, items] of groups) {
      try {
        const result = await request("/api/internal/newsroom/ingest", {
          method: "POST",
          body: JSON.stringify({ sourceKey, items: items.slice(0, 30) })
        });
        storedFromBridge += result.inserted || 0;
      } catch (error) {
        failedGroups++;
        console.error(JSON.stringify({ event: "feedbridge_newsroom_ingest_error", source: sourceKey, error: error.message }));
      }
    }

    console.log(JSON.stringify({
      event: "feedbridge_newsroom_sync",
      state: payload.state || "UNKNOWN",
      sourcesConnected: connectedNames.size,
      fetched: fetchedFromBridge,
      accepted: [...groups.values()].reduce((sum, rows) => sum + rows.length, 0),
      skipped,
      stored: storedFromBridge,
      failedGroups,
      publication: "UNVERIFIED_DRAFT_ONLY"
    }));
  } catch (error) {
    console.error(JSON.stringify({
      event: "feedbridge_newsroom_unavailable",
      endpoint: FEEDBRIDGE_API_BASE,
      error: error.message,
      publication: "UNCHANGED"
    }));
  }
}

await collectFeedBridge();
