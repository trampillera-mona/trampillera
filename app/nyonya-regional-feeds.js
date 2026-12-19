import crypto from "node:crypto";

const FEEDS = [
  { key:"fmt-headlines", name:"Free Malaysia Today · Headlines", publisher:"https://www.freemalaysiatoday.com", url:"https://www.freemalaysiatoday.com/feeds/rss/headlines", fallback:"malaysia" },
  { key:"fmt-main-feed", name:"Free Malaysia Today · Main Feed", publisher:"https://freemalaysiatoday.com", url:"https://cms.freemalaysiatoday.com/feed", fallback:"malaysia" },
  { key:"melaka-hari-ini", name:"Melaka Hari Ini · Latest", publisher:"https://www.melakahariini.my", url:"https://www.melakahariini.my/category/terkini/", format:"html", fallback:"melaka" },
  { key:"malaysiakini-my", name:"Malaysiakini · Malaysia", publisher:"https://www.malaysiakini.com", url:"https://www.malaysiakini.com/my/rss/news.rss", fallback:"malaysia" },
  { key:"malaysia-asia-travel", name:"Malaysia Asia · Travel & Tourism", publisher:"https://malaysia-asia.my", url:"https://malaysia-asia.my/feed", fallback:"malaysia" },
  { key:"cna-asia", name:"CNA · Asia", publisher:"https://www.channelnewsasia.com", url:"https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6511", fallback:"sea" },
  { key:"cna-world", name:"CNA · World", publisher:"https://www.channelnewsasia.com", url:"https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=6311", fallback:"world" },
  { key:"cna-singapore", name:"CNA · Singapore", publisher:"https://www.channelnewsasia.com", url:"https://www.channelnewsasia.com/api/v1/rss-outbound-feed?_format=xml&category=10416", fallback:"sea", countryCode:"SG" },
  { key:"antara-indonesia", name:"ANTARA · Indonesia (English)", publisher:"https://en.antaranews.com", url:"https://en.antaranews.com/rss/latest-news.xml", fallback:"sea", countryCode:"ID" },
  { key:"bangkok-post-thailand", name:"Bangkok Post · Thailand", publisher:"https://www.bangkokpost.com", url:"https://www.bangkokpost.com/rss/data/thailand.xml", fallback:"sea", countryCode:"TH" },
  { key:"vietnam-news-travel", name:"Viet Nam News · Travel", publisher:"https://vietnamnews.vn", url:"https://vietnamnews.vn/rss/travel.rss", fallback:"sea", countryCode:"VN" }
];
const CATEGORIES = [
  ["tourism-travel", /touris|travel|visitor|destination|beach|cruise|airport|attraction|heritage trail|pelancong|pelancongan|percutian|perjalanan|destinasi|pantai|jeti|muzium|sungai|bot pelancong/i],
  ["hospitality", /hotel|resort|homestay|hospitality|accommodation|guesthouse|room booking|hotelier|penginapan|inap desa/i],
  ["business-economy", /business|economy|investment|company|market|trade|jobs|employment|startup|entrepreneur|ringgit/i],
  ["culture-heritage", /culture|heritage|peranakan|baba nyonya|museum|festival|traditional|craft|historic|unesco|warisan|budaya|sejarah|kebudayaan|seni/i],
  ["food-lifestyle", /food|restaurant|cuisine|hawker|street food|chef|cafe|coffee|culinary|lifestyle|makanan|restoran|masakan/i],
  ["transport-infrastructure", /traffic|transport|road|rail|port|infrastructure|bus|ferry|highway|airport|construction|pengangkutan|jalan raya|pelabuhan|lapangan terbang/i],
  ["science-environment", /environment|weather|flood|storm|coast|pollution|conservation|climate|science|research|technology/]
];
const ASEAN = /\b(malaysia|singapore|indonesia|brunei|thailand|vietnam|philippines|cambodia|laos|myanmar|asean|nusantara)\b/i;
const MELAKA = /\b(melaka|malacca|jonker|ayer keroh|klebang|alor gajah|jasin|masjid tanah|durian tunggal|merlimau|melaka raya|portuguese settlement|bandar hilir|pantai puteri|tanjung kling|sungai udang|batu berendam|umbai|pengkalan balak|kuala sungai baru)\b/i;
const MALAYSIA = /\b(malaysia|kuala lumpur|putrajaya|johor|penang|sabah|sarawak|selangor|perak|pahang|kelantan|terengganu|negeri sembilan|perlis|kedah)\b/i;

function decodeXml(value="") {
  return String(value).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1")
    .replace(/<[^>]*>/g," ").replace(/&amp;/g,"&").replace(/&quot;/g,'"')
    .replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">")
    .replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)))
    .replace(/\s+/g," ").trim();
}
function readTag(xml,name) {
  const re=new RegExp("<(?:[\\w.-]+:)?" + name + "\\b[^>]*>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?" + name + "\\s*>","i");
  return decodeXml(xml.match(re)?.[1]||"");
}
function safeHttps(value,base) {
  try { const u=new URL(value,base); return u.protocol==="https:"&&!u.username&&!u.password?u.href:""; } catch { return ""; }
}
function imageFromEntry(entry,base) {
  const patterns=[
    /<(?:media:content|media:thumbnail|enclosure)\b[^>]*url=["']([^"']+)["']/i,
    /<img\b[^>]*src=["']([^"']+)["']/i
  ];
  for(const re of patterns){const value=entry.match(re)?.[1];const url=safeHttps(value,base);if(url)return url;}
  return "";
}
const COUNTRY_RULES = [
  ["MY", /\b(malaysia|kuala lumpur|putrajaya|johor|penang|sabah|sarawak|selangor|perak|pahang|kelantan|terengganu|negeri sembilan|perlis|kedah|melaka|malacca)\b/i],
  ["SG", /\b(singapore|singapura|changi|sentosa|marina bay)\b/i],
  ["ID", /\b(indonesia|jakarta|bali|bandung|surabaya|yogyakarta|nusantara|batam|lombok)\b/i],
  ["TH", /\b(thailand|bangkok|phuket|chiang mai|pattaya|krabi)\b/i],
  ["VN", /\b(vietnam|viet nam|hanoi|ho chi minh|da nang|hoi an|phu quoc)\b/i],
  ["BN", /\b(brunei|bandar seri begawan)\b/i], ["PH", /\b(philippines|manila|cebu|boracay|palawan)\b/i],
  ["KH", /\b(cambodia|phnom penh|siem reap|angkor)\b/i], ["LA", /\b(laos|vientiane|luang prabang)\b/i],
  ["MM", /\b(myanmar|burma|yangon|mandalay)\b/i]
];
export function classifyNyonyaItem(title="",summary="",fallback="world",countryFallback=null) {
  const text=String(title+" "+summary);
  const region=MELAKA.test(text)?"melaka":MALAYSIA.test(text)?"malaysia":ASEAN.test(text)?"sea":fallback==="melaka"?"melaka":fallback==="malaysia"?"malaysia":fallback==="sea"?"sea":"world";
  const category=CATEGORIES.find(([,pattern])=>pattern.test(text))?.[0]||null;
  const countryCode=COUNTRY_RULES.find(([,pattern])=>pattern.test(text))?.[0]||countryFallback||(region==="melaka"||region==="malaysia"?"MY":region==="world"?"INT":null);
  return {region,category,countryCode};
}
export function parseNyonyaRss(xml,source) {
  const entries=[...String(xml).matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)].slice(0,50);
  const rows=[];
  for(const match of entries){
    const entry=match[2];
    const title=readTag(entry,"title");
    const linkTag=entry.match(/<link\b([^>]*)\/?\s*>/i);
    const href=linkTag?.[1]?.match(/href=["']([^"']+)["']/i)?.[1]||"";
    const originalUrl=safeHttps(readTag(entry,"link")||href,source.publisher);
    if(!title||!originalUrl)continue;
    const summary=readTag(entry,"description")||readTag(entry,"summary")||readTag(entry,"content");
    const guid=readTag(entry,"guid")||readTag(entry,"id")||originalUrl;
    const publishedAt=readTag(entry,"pubDate")||readTag(entry,"published")||readTag(entry,"updated");
    const imageUrl=imageFromEntry(entry,source.publisher);
    const classification=classifyNyonyaItem(title,summary,source.fallback,source.countryCode);
    const externalId=crypto.createHash("sha256").update(source.key+"|"+guid+"|"+originalUrl).digest("hex");
    rows.push({sourceKey:source.key,sourceName:source.name,externalId,title:title.slice(0,500),summary:summary.slice(0,600),
      originalUrl,publishedAt:publishedAt||null,imageUrl:imageUrl||null,imageStatus:imageUrl?"RIGHTS_REVIEW":"NO_IMAGE",
      region:classification.region,countryCode:classification.countryCode,category:classification.category,verificationStatus:"UNVERIFIED",publicationStatus:"DRAFT"});
  }
  return rows;
}
export function parseNyonyaHtmlNews(html,source) {
  const blocks=[...String(html).matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)].slice(0,60);
  const rows=[],seen=new Set();
  for(const match of blocks){
    const block=match[1];
    const anchors=[...block.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)];
    const blockTitle=decodeXml(block.match(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i)?.[1]||"");
    let chosen=null,title="";
    for(const a of anchors){
      const href=a[1].match(/\bhref=["']([^"']+)["']/i)?.[1]||"";
      const heading=a[2].match(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i)?.[1]||a[2];
      const candidate=decodeXml(heading);
      if(candidate.length>=12&&safeHttps(href,source.publisher)){chosen=href;title=candidate;break;}
    }
    if(!chosen||!title||seen.has(chosen))continue;
    const originalUrl=safeHttps(chosen,source.publisher);
    if(!originalUrl)continue;seen.add(chosen);
    if(/\b(foto|photo|gambar|image|caption)\b/i.test(title)){
      const slug=new URL(originalUrl).pathname.split("/").filter(Boolean).pop()||"";
      if(slug)title=slug.replace(/[-_]+/g," ").toUpperCase();
    }
    const paragraph=decodeXml(block.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1]||"");
    const summary=paragraph||decodeXml(block).replace(title,"").trim();
    const date=block.match(/<time\b[^>]*datetime=["']([^"']+)["']/i)?.[1]||"";
    const imageUrl=imageFromEntry(block,source.publisher);
    const classification=classifyNyonyaItem(title,summary,source.fallback,source.countryCode);
    const externalId=crypto.createHash("sha256").update(source.key+"|"+originalUrl).digest("hex");
    rows.push({sourceKey:source.key,sourceName:source.name,externalId,title:title.slice(0,500),summary:summary.slice(0,600),
      originalUrl,publishedAt:date||null,imageUrl:imageUrl||null,imageStatus:imageUrl?"RIGHTS_REVIEW":"NO_IMAGE",
      region:classification.region,countryCode:classification.countryCode,category:classification.category,verificationStatus:"UNVERIFIED",publicationStatus:"DRAFT"});
  }
  if(!blocks.length)throw new Error("Melaka page returned no article cards; HTML structure may have changed");
  return rows;
}
async function fetchFeed(source) {
  const response=await fetch(source.url,{redirect:"follow",signal:AbortSignal.timeout(12000),headers:{
    "user-agent":"NYONYA-Regional-Newsroom/1.0 (+https://trampillera.com)",
    accept:source.format==="html"?"text/html,application/xhtml+xml":"application/rss+xml, application/atom+xml, application/xml, text/xml"
  }});
  if(!response.ok)throw new Error("HTTP "+response.status);
  const finalUrl=new URL(response.url||source.url);
  const allowedHost=new URL(source.feedHost||source.publisher).hostname;
  if(finalUrl.protocol!=="https:"||!(finalUrl.hostname===allowedHost||finalUrl.hostname.endsWith("."+allowedHost)))throw new Error("Feed redirect left publisher domain");
  const xml=await response.text();
  if(xml.length>2_000_000)throw new Error("Feed exceeded 2 MB limit");
  if(source.format==="html")return parseNyonyaHtmlNews(xml,source);
  if(!/<(?:rss|feed|rdf:RDF)\b/i.test(xml))throw new Error("Publisher endpoint returned HTML or an unsupported document, not RSS/Atom XML");
  return parseNyonyaRss(xml,source);
}
export function createNyonyaRegionalFeedRouter({express,pool,requireAdmin}) {
  const router=express.Router();
  let lastRunAt=null,lastRunState="NOT_STARTED",lastErrors=[],busy=false;
  const publicPreview=()=>String(process.env.SEA_FEED_PUBLIC||"false").toLowerCase()==="true";
  async function ensureTable(){
    await pool.query(`CREATE TABLE IF NOT EXISTS nyonya_regional_feed_items(
      id BIGSERIAL PRIMARY KEY,source_key TEXT NOT NULL,source_name TEXT NOT NULL,external_id TEXT NOT NULL,
      title TEXT NOT NULL,summary TEXT NOT NULL DEFAULT '',original_url TEXT NOT NULL,published_at TIMESTAMPTZ,
      image_url TEXT,image_status TEXT NOT NULL DEFAULT 'NO_IMAGE',region TEXT NOT NULL CHECK(region IN ('melaka','malaysia','sea','world')),
      category TEXT,country_code TEXT,content_rights_status TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
      verification_status TEXT NOT NULL DEFAULT 'UNVERIFIED',publication_status TEXT NOT NULL DEFAULT 'DRAFT',
      reviewed_at TIMESTAMPTZ,reviewed_by TEXT,
      first_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(source_key,external_id))`);
    await pool.query("ALTER TABLE nyonya_regional_feed_items ADD COLUMN IF NOT EXISTS country_code TEXT");
    await pool.query("ALTER TABLE nyonya_regional_feed_items ADD COLUMN IF NOT EXISTS content_rights_status TEXT NOT NULL DEFAULT 'PENDING_REVIEW'");
    await pool.query("ALTER TABLE nyonya_regional_feed_items ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ");
    await pool.query("ALTER TABLE nyonya_regional_feed_items ADD COLUMN IF NOT EXISTS reviewed_by TEXT");
    await pool.query("CREATE INDEX IF NOT EXISTS nyonya_regional_feed_items_region_date_idx ON nyonya_regional_feed_items(region,published_at DESC)");
    await pool.query("CREATE INDEX IF NOT EXISTS nyonya_regional_feed_items_public_idx ON nyonya_regional_feed_items(region,publication_status,verification_status,published_at DESC)");
    await pool.query("CREATE TABLE IF NOT EXISTS nyonya_regional_feed_sources(source_key TEXT PRIMARY KEY,source_name TEXT NOT NULL,source_url TEXT NOT NULL,country_code TEXT,region TEXT NOT NULL,connection_status TEXT NOT NULL DEFAULT 'CONFIGURED',ingestion_status TEXT NOT NULL DEFAULT 'NOT_RUN',last_checked_at TIMESTAMPTZ,last_success_at TIMESTAMPTZ,last_error TEXT NOT NULL DEFAULT '',editorial_status TEXT NOT NULL DEFAULT 'PENDING_REVIEW',updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
    await pool.query("ALTER TABLE nyonya_regional_feed_sources ADD COLUMN IF NOT EXISTS editorial_status TEXT NOT NULL DEFAULT 'PENDING_REVIEW'");
  }
  async function sync(){
    if(busy)return {state:"BUSY"};
    busy=true;const errors=[];let fetched=0,inserted=0;
    try{
      await ensureTable();
      for(const source of FEEDS){
        try{
          const items=await fetchFeed(source);fetched+=items.length;
          await pool.query("INSERT INTO nyonya_regional_feed_sources(source_key,source_name,source_url,country_code,region,connection_status,ingestion_status,last_checked_at,last_success_at,last_error) VALUES($1,$2,$3,$4,$5,'CONNECTED','INGESTING',NOW(),NOW(),'') ON CONFLICT(source_key) DO UPDATE SET source_name=EXCLUDED.source_name,source_url=EXCLUDED.source_url,country_code=EXCLUDED.country_code,region=EXCLUDED.region,connection_status='CONNECTED',ingestion_status='INGESTING',last_checked_at=NOW(),last_success_at=NOW(),last_error='',updated_at=NOW()",[source.key,source.name,source.url,source.countryCode||null,source.fallback]);
          for(const item of items){
            const r=await pool.query(`INSERT INTO nyonya_regional_feed_items
              (source_key,source_name,external_id,title,summary,original_url,published_at,image_url,image_status,region,category,country_code)
              VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
              ON CONFLICT(source_key,external_id) DO UPDATE SET last_seen_at=NOW(),
                title=EXCLUDED.title,region=EXCLUDED.region,category=EXCLUDED.category,
                published_at=COALESCE(EXCLUDED.published_at,nyonya_regional_feed_items.published_at),
                image_url=COALESCE(nyonya_regional_feed_items.image_url,EXCLUDED.image_url),
                summary=CASE WHEN EXCLUDED.summary<>'' THEN EXCLUDED.summary ELSE nyonya_regional_feed_items.summary END,
                country_code=COALESCE(EXCLUDED.country_code,nyonya_regional_feed_items.country_code)
              RETURNING (xmax=0) AS inserted`,
              [item.sourceKey,item.sourceName,item.externalId,item.title,item.summary,item.originalUrl,
                item.publishedAt&&Number.isFinite(Date.parse(item.publishedAt))?new Date(item.publishedAt):null,
                item.imageUrl,item.imageStatus,item.region,item.category,item.countryCode]);
            if(r.rows[0]?.inserted)inserted++;
          }
          await pool.query("UPDATE nyonya_regional_feed_sources SET ingestion_status='INGESTED',updated_at=NOW() WHERE source_key=$1",[source.key]);
        }catch(error){
          errors.push({source:source.key,error:error.message});
          await pool.query("INSERT INTO nyonya_regional_feed_sources(source_key,source_name,source_url,country_code,region,connection_status,ingestion_status,last_checked_at,last_error) VALUES($1,$2,$3,$4,$5,'ERROR','ERROR',NOW(),$6) ON CONFLICT(source_key) DO UPDATE SET connection_status='ERROR',ingestion_status='ERROR',last_checked_at=NOW(),last_error=EXCLUDED.last_error,updated_at=NOW()",[source.key,source.name,source.url,source.countryCode||null,source.fallback,String(error.message).slice(0,500)]);
        }
      }
      lastRunAt=new Date().toISOString();lastErrors=errors;lastRunState=errors.length===FEEDS.length?"FAILED":errors.length?"PARTIAL":"OK";
      console.log(JSON.stringify({event:"nyonya_rss_sync",state:lastRunState,sources:FEEDS.length,fetched,inserted,failedSources:errors}));
      return {state:lastRunState,fetched,inserted,errors};
    }finally{busy=false;}
  }
  router.get("/status",async(_req,res)=>{
    refreshIfStale();
    try{
      await ensureTable();
      const r=await pool.query(`SELECT COUNT(*)::int AS total,
        COUNT(*) FILTER(WHERE region='melaka')::int AS melaka,
        COUNT(*) FILTER(WHERE region='malaysia')::int AS malaysia,
        COUNT(*) FILTER(WHERE region='sea')::int AS sea,
        COUNT(*) FILTER(WHERE region='world')::int AS world,
        COUNT(*) FILTER(WHERE verification_status='UNVERIFIED')::int AS unverified,
        COUNT(*) FILTER(WHERE publication_status='DRAFT')::int AS draft,
        COUNT(*) FILTER(WHERE verification_status='VERIFIED' AND publication_status='PUBLISHED' AND content_rights_status='APPROVED')::int AS published
        FROM nyonya_regional_feed_items`);
      const sourceRows=await pool.query("SELECT source_key,source_name,source_url,country_code,region,connection_status,ingestion_status,editorial_status,last_checked_at,last_success_at,last_error FROM nyonya_regional_feed_sources ORDER BY source_name");
      res.set("Cache-Control","no-store");
      res.json({service:"NYONYA Regional RSS",state:lastRunState,lastRunAt,publicPreview:publicPreview(),
        schedule:"30_MINUTES_WHILE_WEB_SERVICE_AWAKE",configuredSources:FEEDS.length,sources:sourceRows.rows,counts:r.rows[0],errors:lastErrors});
    }catch(error){res.status(503).json({state:"UNAVAILABLE",error:error.message});}
  });
  function refreshIfStale(){if(!busy&&(!lastRunAt||Date.now()-Date.parse(lastRunAt)>15*60*1000))sync().catch(error=>console.error("[NYONYA_RSS_ON_DEMAND]",error.message));}
  async function readPage(req,res){
    refreshIfStale();
    if(!publicPreview())return res.status(403).json({error:"SEA_FEED_PUBLIC is disabled. Regional feed previews are not public."});
    try{
      await ensureTable();
      const region=["melaka","malaysia","sea","world"].includes(req.query.region)?req.query.region:null;
      const category=["tourism-travel","hospitality","business-economy","culture-heritage","food-lifestyle","transport-infrastructure","science-environment"].includes(req.query.category)?req.query.category:null;
      const q=String(req.query.q||"").trim().slice(0,120);
      const limit=Math.min(40,Math.max(1,Number.parseInt(req.query.limit,10)||24));
      const clauses=[],values=[];
      if(region){values.push(region);clauses.push("region=$"+values.length);}
      if(category){values.push(category);clauses.push("category=$"+values.length);}
      if(q){values.push("%"+q.replace(/[\\%_]/g,"\\$&")+"%");clauses.push("(title ILIKE $"+values.length+" OR summary ILIKE $"+values.length+" OR source_name ILIKE $"+values.length+")");}
      if(req.query.cursor&&/^\d+$/.test(String(req.query.cursor))){values.push(String(req.query.cursor));clauses.push("id < $"+values.length);}
      const where=clauses.length?"WHERE "+clauses.join(" AND "):"";
      values.push(limit+1);
      const sql="SELECT id,source_name,title,summary,original_url,published_at,CASE WHEN image_status='RIGHTS_APPROVED' THEN image_url ELSE NULL END AS image_url,image_status,region,category,verification_status,publication_status,first_seen_at FROM nyonya_regional_feed_items "+where+" ORDER BY id DESC LIMIT $"+values.length;
      const r=await pool.query(sql,values);
      const hasMore=r.rows.length>limit,items=r.rows.slice(0,limit);
      res.set("Cache-Control","no-store");
      res.json({mode:"PREVIEW_ONLY",items:items.map(item=>({...item,editorialLabel:"UNVERIFIED · NOT PUBLISHED"})),count:items.length,hasMore,nextCursor:hasMore?String(items[items.length-1].id):null,publication:"DISABLED",note:"RSS metadata is shown for editorial preview only. Human verification and rights approval are required before publication."});
    }catch(error){res.status(503).json({error:"Regional preview is temporarily unavailable.",detail:error.message});}
  }
  router.get("/preview",readPage);
  router.get("/items",readPage);
  router.get("/item/:id",async(req,res)=>{
    if(!publicPreview())return res.status(403).json({error:"Regional preview is disabled."});
    if(!/^\d+$/.test(String(req.params.id)))return res.status(400).json({error:"Invalid story identifier."});
    try{
      await ensureTable();
      const sql="SELECT id,source_name,title,summary,original_url,published_at,CASE WHEN image_status='RIGHTS_APPROVED' THEN image_url ELSE NULL END AS image_url,image_status,region,category,verification_status,publication_status,first_seen_at FROM nyonya_regional_feed_items WHERE id=$1 LIMIT 1";
      const r=await pool.query(sql,[req.params.id]);
      if(!r.rowCount)return res.status(404).json({error:"Story not found."});
      res.set("Cache-Control","no-store");
      res.json({mode:"PREVIEW_ONLY",item:{...r.rows[0],editorialLabel:"UNVERIFIED · NOT PUBLISHED"},publication:"DISABLED"});
    }catch(error){res.status(503).json({error:"Story preview is temporarily unavailable.",detail:error.message});}
  });
  router.get("/regional-newsroom",async(req,res)=>{
    try{
      await ensureTable();
      const region=["melaka","malaysia","sea","world"].includes(req.query.region)?req.query.region:null;
      const limit=Math.min(60,Math.max(1,Number.parseInt(req.query.limit,10)||40));
      const [counts,items]=await Promise.all([
        pool.query("SELECT region,COUNT(*) FILTER(WHERE publication_status='DRAFT')::int AS draft,COUNT(*) FILTER(WHERE publication_status='PUBLISHED' AND verification_status='VERIFIED' AND content_rights_status='APPROVED')::int AS published,COUNT(*) FILTER(WHERE publication_status<>'REJECTED' AND (publication_status='DRAFT' OR verification_status<>'VERIFIED' OR content_rights_status<>'APPROVED'))::int AS incoming FROM nyonya_regional_feed_items GROUP BY region"),
        pool.query("SELECT id,source_name,title,summary,original_url,published_at,CASE WHEN image_status='RIGHTS_APPROVED' THEN image_url ELSE NULL END AS image_url,image_status,region,category,country_code,verification_status,publication_status FROM nyonya_regional_feed_items WHERE verification_status='VERIFIED' AND publication_status='PUBLISHED' AND content_rights_status='APPROVED' AND ($1::text IS NULL OR region=$1) ORDER BY published_at DESC NULLS LAST,id DESC LIMIT $2",[region,limit])
      ]);
      const summary={melaka:{incoming:0,draft:0,published:0},malaysia:{incoming:0,draft:0,published:0},sea:{incoming:0,draft:0,published:0},world:{incoming:0,draft:0,published:0}};
      for(const row of counts.rows)if(summary[row.region])summary[row.region]={incoming:row.incoming,draft:row.draft,published:row.published};
      res.set("Cache-Control","no-store");
      res.json({service:"NYONYA Regional Newsroom",mode:"PUBLIC_APPROVED_ONLY",counts:summary,items:items.rows,editorialGate:"VERIFIED_AND_PUBLISHED",rightsGate:"CONTENT_RIGHTS_APPROVED",note:"Only editor-approved material is public. Incoming drafts remain in the protected editorial desk."});
    }catch(error){res.status(503).json({error:"Regional newsroom unavailable.",detail:error.message});}
  });
  router.get("/editorial",requireAdmin,async(req,res)=>{
    try{
      await ensureTable();
      const region=["melaka","malaysia","sea","world"].includes(req.query.region)?req.query.region:null;
      const limit=Math.min(100,Math.max(1,Number.parseInt(req.query.limit,10)||50));
      const r=await pool.query("SELECT id,source_key,source_name,title,summary,original_url,published_at,image_url,image_status,region,category,country_code,verification_status,publication_status,content_rights_status,first_seen_at,last_seen_at FROM nyonya_regional_feed_items WHERE ($1::text IS NULL OR region=$1) AND publication_status='DRAFT' ORDER BY published_at DESC NULLS LAST,id DESC LIMIT $2",[region,limit]);
      res.set("Cache-Control","no-store");res.json({mode:"ADMIN_EDITORIAL_REVIEW",items:r.rows,count:r.rowCount});
    }catch(error){res.status(503).json({error:"Editorial queue unavailable.",detail:error.message});}
  });
  router.post("/item/:id/approve",requireAdmin,async(req,res)=>{
    if(!/^\d+$/.test(String(req.params.id)))return res.status(400).json({error:"Invalid story identifier."});
    if(req.body?.contentRightsApproved!==true)return res.status(400).json({error:"Explicit content-rights approval is required before publication."});
    const actor=String(req.session?.actor||"admin").slice(0,120);
    const client=await pool.connect();
    try{
      await client.query("BEGIN");
      const current=await client.query("SELECT id,image_url,image_status,publication_status FROM nyonya_regional_feed_items WHERE id=$1 FOR UPDATE",[req.params.id]);
      if(!current.rowCount){await client.query("ROLLBACK");return res.status(404).json({error:"Story not found."});}
      if(current.rows[0].publication_status!=="DRAFT"){await client.query("ROLLBACK");return res.status(409).json({error:"Only draft stories can be approved."});}
      const imageApproved=req.body?.imageRightsApproved===true;
      if(imageApproved&&!current.rows[0].image_url){await client.query("ROLLBACK");return res.status(400).json({error:"No source image exists to approve."});}
      const updated=await client.query("UPDATE nyonya_regional_feed_items SET verification_status='VERIFIED',publication_status='PUBLISHED',content_rights_status='APPROVED',image_status=CASE WHEN $2::boolean THEN 'RIGHTS_APPROVED' ELSE image_status END,reviewed_at=NOW(),reviewed_by=$3,last_seen_at=NOW() WHERE id=$1 RETURNING id,title,region,country_code,verification_status,publication_status,content_rights_status,image_status,reviewed_at,reviewed_by",[req.params.id,imageApproved,actor]);
      const item=updated.rows[0];
      await client.query("INSERT INTO audit_events(action,entity_type,entity_key,details,actor) VALUES('NYONYA_STORY_APPROVED','nyonya_regional_feed_item',$1,$2,$3)",[String(item.id),JSON.stringify({region:item.region,imageRightsApproved:imageApproved}),actor]);
      await client.query("COMMIT");
      res.set("Cache-Control","no-store");res.json({approved:true,item});
    }catch(error){await client.query("ROLLBACK");res.status(500).json({error:"Editorial approval failed."});}
    finally{client.release();}
  });
  router.post("/item/:id/reject",requireAdmin,async(req,res)=>{
    if(!/^\d+$/.test(String(req.params.id)))return res.status(400).json({error:"Invalid story identifier."});
    const actor=String(req.session?.actor||"admin").slice(0,120),reason=String(req.body?.reason||"").trim().slice(0,500);
    if(reason.length<4)return res.status(400).json({error:"A short editorial rejection reason is required."});
    const r=await pool.query("UPDATE nyonya_regional_feed_items SET publication_status='REJECTED',reviewed_at=NOW(),reviewed_by=$2,last_seen_at=NOW() WHERE id=$1 AND publication_status='DRAFT' RETURNING id,title,region,publication_status,reviewed_at,reviewed_by",[req.params.id,actor]);
    if(!r.rowCount)return res.status(404).json({error:"Draft not found or already reviewed."});
    await pool.query("INSERT INTO audit_events(action,entity_type,entity_key,details,actor) VALUES('NYONYA_STORY_REJECTED','nyonya_regional_feed_item',$1,$2,$3)",[String(r.rows[0].id),JSON.stringify({reason}),actor]);
    res.set("Cache-Control","no-store");res.json({rejected:true,item:r.rows[0]});
  });
  let timer=null;
  return {router,start:async()=>{
    await ensureTable();
    await sync();
    timer=setInterval(()=>sync().catch(error=>console.error("[NYONYA_RSS_SYNC]",error.message)),30*60*1000);
    timer.unref?.();
  },stop:()=>{if(timer)clearInterval(timer);}};
}
