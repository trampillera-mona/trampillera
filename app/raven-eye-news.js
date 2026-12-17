const REGION_FEEDS = {
  WORLD: [["US","en-US","US:en"],["GB","en-GB","GB:en"],["SG","en-SG","SG:en"],["AU","en-AU","AU:en"],["DE","de","DE:de"],["ZA","en-ZA","ZA:en"]],
  SEA: [["MY","en","MY:en"],["SG","en-SG","SG:en"],["ID","en","ID:en"],["PH","en-PH","PH:en"],["TH","en","TH:en"],["VN","en","VN:en"]],
  US: [["US","en-US","US:en"],["CA","en-CA","CA:en"],["MX","es-419","MX:es-419"]],
  ASIA: [["JP","ja","JP:ja"],["KR","ko","KR:ko"],["IN","en-IN","IN:en"],["SG","en-SG","SG:en"],["PH","en-PH","PH:en"],["ID","en","ID:en"]],
  EUROPE: [["GB","en-GB","GB:en"],["DE","de","DE:de"],["FR","fr","FR:fr"],["IT","it","IT:it"],["NL","nl","NL:nl"],["SE","sv","SE:sv"]],
  RUSSIA: [["RU","ru","RU:ru"]],
  AUSTRALIA: [["AU","en-AU","AU:en"],["NZ","en-NZ","NZ:en"]],
  AFRICA: [["NG","en-NG","NG:en"],["ZA","en-ZA","ZA:en"],["KE","en","KE:en"],["EG","ar","EG:ar"]]
};
function decodeXml(value="") {
  return String(value).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n))).replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16))).replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
}
function tag(block,name){const match=block.match(new RegExp("<"+name+"(?:\\s[^>]*)?>([\\s\\S]*?)</"+name+">","i"));return match?decodeXml(match[1]):"";}
function parseFeed(xml,region,country) {
  return [...String(xml).matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].slice(0,15).map(match=>{
    const block=match[1],rawLink=tag(block,"link");let link="";
    try{const parsed=new URL(rawLink);if(parsed.protocol==="https:")link=parsed.toString();}catch{}
    return {title:tag(block,"title"),link,publishedAt:tag(block,"pubDate"),source:tag(block,"source")||country,region,country};
  }).filter(item=>item.title&&item.link);
}
export function createRavenEyeNewsRouter({express,fetchImpl=fetch,now=Date.now}={}) {
  if(!express?.Router)throw new TypeError("An Express-compatible instance is required.");
  const router=express.Router();
  router.use((req,res,next)=>{
    if(req.method==="GET"||req.method==="OPTIONS"){
      res.set("Access-Control-Allow-Origin","*");
      res.set("Access-Control-Allow-Methods","GET, OPTIONS");
      res.set("Access-Control-Allow-Headers","Accept");
      if(req.method==="OPTIONS")return res.sendStatus(204);
    }
    next();
  });
  router.get("/",async(req,res)=>{
    const region=String(req.query.region||"SEA").toUpperCase();
    const editions=REGION_FEEDS[region];
    if(!editions)return res.status(400).json({error:"Unsupported news region.",availableRegions:Object.keys(REGION_FEEDS)});
    const settled=await Promise.allSettled(editions.map(async([country,hl,ceid])=>{
      const url=new URL("https://news.google.com/rss");url.searchParams.set("hl",hl);url.searchParams.set("gl",country);url.searchParams.set("ceid",ceid);
      const response=await fetchImpl(url,{redirect:"error",signal:AbortSignal.timeout(7000),headers:{Accept:"application/rss+xml, application/xml, text/xml"}});
      if(!response.ok)throw new Error("RSS HTTP "+response.status);
      const xml=await response.text();if(xml.length>1_500_000)throw new Error("RSS response too large");
      return parseFeed(xml,region,country);
    }));
    const items=settled.flatMap(result=>result.status==="fulfilled"?result.value:[]);
    const unique=new Map();for(const item of items)if(!unique.has(item.link))unique.set(item.link,item);
    const rows=[...unique.values()].slice(0,45);
    res.set("Cache-Control","public, max-age=180");
    res.json({service:"RAVEN'S EYE REGIONAL RSS",region,feedsRequested:editions.length,feedsSucceeded:settled.filter(x=>x.status==="fulfilled").length,items:rows,fetchedAt:new Date(now()).toISOString()});
  });
  return router;
}
