export const NEWS_CATEGORIES = Object.freeze([
  "aerospace-space", "maritime-shipbuilding", "defence-technology",
  "electronics-robotics", "industrial-production", "defence-markets-economics",
  "energy-infrastructure", "research-innovation", "supply-chains",
  "international-events", "strategy-analysis",
  "local-news", "tourism-travel", "business-economy", "culture-heritage",
  "food-lifestyle", "events-entertainment", "education-science",
  "environment-weather", "transport-infrastructure", "community"
]);

export const NEWS_REGIONS = Object.freeze([
  "southern-serbia", "kosovo-metohija", "western-balkans", "serbia", "regional",
  "bosnia-and-herzegovina", "montenegro", "croatia", "albania", "north-macedonia",
  "slovenia", "bulgaria", "romania", "greece", "turkey",
  "poland", "dolnoslaskie", "kujawsko-pomorskie", "lubelskie", "lubuskie", "lodzkie", "malopolskie", "mazowieckie", "opolskie", "podkarpackie", "podlaskie", "pomorskie", "slaskie", "swietokrzyskie", "warminsko-mazurskie", "wielkopolskie", "zachodniopomorskie",
  "malaysia", "melaka", "singapore", "indonesia", "brunei", "thailand",
  "vietnam", "philippines", "cambodia", "laos", "myanmar", "nusantara", "southeast-asia"
]);

export const NEWS_COUNTRIES = Object.freeze(["PL","RS","XK","BA","ME","HR","AL","MK","SI","BG","RO","GR","TR","MY","SG","ID","BN","TH","VN","PH","KH","LA","MM","WB","SEA","INT"]);
export const NEWS_LANGUAGES = Object.freeze(["pl","sr-Cyrl","sr-Latn","sq","bs","hr","cnr","mk","sl","bg","ro","el","tr","ms","id","zh","ta","th","vi","tl","km","lo","my","en","und","mul"]);

export function normalizeLocalAudience(countryCode) {
  if (["PL","RS","XK","BA","ME","HR","AL","MK","SI","BG","RO","GR","TR","MY","SG","ID","BN","TH","VN","PH","KH","LA","MM"].includes(countryCode)) return "LOCAL_IMPACT";
  if (["WB","SEA"].includes(countryCode)) return "REGIONAL_CONTEXT";
  return "INTERNATIONAL_CONTEXT";
}

function inferPolishRegion(text) {
  const regions = [
    ["dolnoslaskie", /dolnoslask|lower silesia|wroclaw|legnica|walbrzych|jelenia gora/],
    ["kujawsko-pomorskie", /kujawsko|kujawian|pomeranian voivodeship|bydgoszcz|torun|wloclawek|grudziadz/],
    ["lubelskie", /lubelski|lublin|zamosc|chel m|biala podlaska/],
    ["lubuskie", /lubusk|gorzow wielkopolski|zielona gora/],
    ["lodzkie", /lodzk|lodz|piotrkow trybunalski|skierniewice/],
    ["malopolskie", /malopol|lesser poland|krakow|tarnow|nowy sacz/],
    ["mazowieckie", /mazowieck|masovian|warsaw|warszawa|radom|plock|siedlce|ostroleka/],
    ["opolskie", /\\bopolsk|opole|kedzierzyn|kluczbork/],
    ["podkarpackie", /podkarpack|subcarpathian|rzeszow|przemysl|krosno|tarnobrzeg/],
    ["podlaskie", /podlask|bialystok|lomza|suwalki/],
    ["pomorskie", /pomorsk|pomeranian|gdansk|gdynia|sopot|slupsk|tczew/],
    ["slaskie", /slask|silesian|katowice|gliwice|czestochowa|bielsko|bytom|zabrze|rybnik/],
    ["swietokrzyskie", /swietokrzys|holy cross|kielce|ostrowiec swietokrzyski/],
    ["warminsko-mazurskie", /warminsko|warmian|masurian|olsztyn|elblag|elk/],
    ["wielkopolskie", /wielkopol|greater poland|poznan|kalisz|konin|leszno|pila/],
    ["zachodniopomorskie", /zachodniopomorsk|west pomeranian|szczecin|koszalin|swinoujscie/]
  ];
  const matches = regions.filter(([,pattern]) => pattern.test(text));
  return matches.length === 1 ? matches[0][0] : "poland";
}

export function inferNewsRegion(countryCode, value = "") {
  const code=String(countryCode||"INT").toUpperCase();
  const text=String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[łŁ]/g,"l").toLowerCase();
  if(code==="PL") return inferPolishRegion(text);
  if(code==="MY" && /\b(melaka|malacca|jonker street|a famosa|st paul'?s hill|bukit st paul|melaka river|alor gajah|jasin|masjid tanah|ayer keroh|klebang|cheng|durian tunggal|merlimau)\b/.test(text)) return "Melaka";
  if(code==="MY") return "Malaysia";
  if(code==="SEA") return "Southeast Asia";
  if(code==="INT") return "International";
  return ({SG:"Singapore",ID:"Indonesia",BN:"Brunei",TH:"Thailand",VN:"Vietnam",PH:"Philippines",KH:"Cambodia",LA:"Laos",MM:"Myanmar",RS:"Serbia",XK:"Kosovo and Metohija",BA:"Bosnia and Herzegovina",ME:"Montenegro",HR:"Croatia",AL:"Albania",MK:"North Macedonia",SI:"Slovenia",BG:"Bulgaria",RO:"Romania",GR:"Greece",TR:"European Turkey",WB:"Western Balkans"})[code] || code;
}

export function inferNewsCountry(value, fallbackCountry = "INT") {
  const text=String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const rules=[
    ["PL",/poland|polska|warsaw|warszawa|krakow|krakow|gdansk|wroclaw|poznan|lodz|lublin|szczecin|bydgoszcz|bialystok|katowice|rzeszow|olsztyn|kielce|opole|gorzow|zielona gora|torun|gdynia|sopot|radom|plock|elblag|suwalki|polish government|polish parliament|sejm|senat rp/],
    ["RS",/serbia|belgrade|vranje|nis|leskovac|novi sad|presevo|bujanovac|kragujevac/],
    ["XK",/kosovo|pristina|prishtina|mitrovica|peja|prizren|gjilan/],
    ["BA",/bosnia|herzegovina|sarajevo|banja luka|mostar|tuzla|gorazde/],
    ["ME",/montenegro|podgorica|niksic|bar, montenegro/],
    ["HR",/croatia|zagreb|split|rijeka|osijek/],
    ["AL",/albania|tirana|durres|shkoder|vlore/],
    ["MK",/north macedonia|skopje|bitola|tetovo|ohrid/],
    ["SI",/slovenia|ljubljana|maribor|koper/],
    ["BG",/bulgaria|sofia|plovdiv|varna/],
    ["RO",/romania|bucharest|cluj|timisoara|iasi/],
    ["GR",/greece|athens|thessaloniki|patras|larissa/],
    ["TR",/turkey|turkiye|istanbul|edirne|kirklareli/],
    ["MY",/malaysia|melaka|malacca|kuala lumpur|johor|penang|sabah|sarawak|langkawi/],
    ["SG",/singapore/], ["ID",/indonesia|jakarta|bali|nusantara/], ["BN",/brunei/],
    ["TH",/thailand|bangkok|phuket/], ["VN",/vietnam|hanoi|ho chi minh/],
    ["PH",/philippines|manila/], ["KH",/cambodia|phnom penh/], ["LA",/laos|vientiane/], ["MM",/myanmar|yangon/]
  ];
  const matches=rules.filter(([,pattern])=>pattern.test(text));
  return matches.length===1?matches[0][0]:fallbackCountry;
}

export function isInternationalFeedItem(title, summary, originalUrl) {
  let pathname="";
  try { pathname=new URL(originalUrl).pathname.toLowerCase(); } catch {}
  const internationalPath=/(^|\/)(svet|svijet|world|international|global)(\/|$)/.test(pathname);
  const internationalSection=/(^|[\\s:/-])(svet|svijet|world news|international news|global news)([\\s:/-]|$)/i.test(String(title||"")+" "+String(summary||""));
  return internationalPath || internationalSection;
}

export function buildLocalRelevance(audienceMode) {
  if (audienceMode==="LOCAL_IMPACT") return "EDITORIAL ASSESSMENT PENDING: assess local employment, public spending, procurement, infrastructure, safety, environment and municipal impact. Do not infer impact from the headline alone.";
  if (audienceMode==="REGIONAL_CONTEXT") return "REGIONAL ASSESSMENT PENDING: assess cross-border effects, supply chains, transport, energy links and regional cooperation. Country-specific impacts must be separated.";
  return "INTERNATIONAL CONTEXT: assess relevance to Balkan countries before local framing. Do not assign a local impact without evidence.";
}

export function validateNewsSourceUrl(value) {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password &&
      !url.port && !url.hash && !url.search &&
      !["localhost", "127.0.0.1", "::1"].includes(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function publicNewsEligibility(item) {
  return Boolean(item &&
    item.enabled === true &&
    item.rights_status === "APPROVED" &&
    item.verification_status === "VERIFIED" &&
    item.publication_status === "PUBLISHED" &&
    typeof item.image_url === "string" && item.image_url.trim().length > 0 &&
    ["REFERENCE_LICENSED","GENERATED"].includes(item.image_status));
}

export function normalizeReviewInput(body = {}) {
  const verification = body.verificationStatus;
  const publication = body.publicationStatus;
  if (!["UNVERIFIED", "PARTIALLY_VERIFIED", "VERIFIED", "DISPUTED"].includes(verification)) return null;
  if (!["DRAFT", "PUBLISHED", "ARCHIVED"].includes(publication)) return null;
  if (publication === "PUBLISHED" && verification !== "VERIFIED") return null;
  const verificationNotes = typeof body.verificationNotes === "string" ? body.verificationNotes.trim().slice(0, 5000) : "";
  if (verification === "PARTIALLY_VERIFIED" && !verificationNotes) return null;
  return {
    verificationStatus: verification,
    publicationStatus: publication,
    verificationNotes
  };
}

export function extractNewsImage(html, articleUrl) {
  let article;
  try { article = new URL(articleUrl); } catch { return ""; }
  if (article.protocol !== "https:" || article.username || article.password) return "";
  const tags = String(html || "").match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const attrs = {};
    for (const match of tag.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/g)) {
      const raw = match[2] || "";
      attrs[match[1].toLowerCase()] = raw.replace(/^["']|["']$/g, "");
    }
    const key = String(attrs.property || attrs.name || "").toLowerCase();
    if (!["og:image","og:image:url","twitter:image","twitter:image:src"].includes(key)) continue;
    try {
      const image = new URL(attrs.content || "", article);
      if (image.protocol === "https:" && !image.username && !image.password) return image.href;
    } catch {}
  }
  return "";
}

export function isPublisherArticleUrl(articleUrl, publisherUrl) {
  try {
    const article = new URL(articleUrl);
    const publisher = new URL(publisherUrl);
    if (article.protocol !== "https:" || publisher.protocol !== "https:" ||
        article.username || article.password || publisher.username || publisher.password) return false;
    const a = article.hostname.toLowerCase();
    const p = publisher.hostname.toLowerCase();
    return a === p || a.endsWith("." + p) || p.endsWith("." + a);
  } catch {
    return false;
  }
}
