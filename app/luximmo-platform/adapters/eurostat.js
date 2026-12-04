const API_ROOT = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/";
const DATASET = "prc_hpi_q";
const ALLOWED_GEO = new Set(["AT","BE","BG","CY","CZ","DE","DK","EE","EL","ES","FI","FR","HR","HU","IE","IS","IT","LI","LT","LU","LV","MT","NL","NO","PL","PT","RO","SE","SI","SK","TR","UK","RS","CH"]);
function dimensionCodes(dimension) {
  const index = dimension?.category?.index;
  if (Array.isArray(index)) return index;
  if (index && typeof index === "object") return Object.entries(index).sort((a,b)=>a[1]-b[1]).map(([code])=>code);
  return [];
}
export function flattenEurostatJsonStat(payload) {
  if (!payload || !Array.isArray(payload.id) || !Array.isArray(payload.size) || !payload.value) throw new Error("EUROSTAT_JSONSTAT_INVALID");
  const dims = payload.id.map((id)=>({id,codes:dimensionCodes(payload.dimension?.[id])}));
  const total = payload.size.reduce((a,b)=>a*b,1);
  const entries = Array.isArray(payload.value) ? payload.value.map((v,i)=>[String(i),v]) : Object.entries(payload.value);
  const rows = [];
  for (const [rawIndex,value] of entries) {
    if (value===null || value===undefined || value===":") continue;
    let index=Number(rawIndex);
    if (!Number.isSafeInteger(index)||index<0||index>=total||!Number.isFinite(Number(value))) continue;
    const positions=new Array(dims.length);
    for(let i=dims.length-1;i>=0;i--){positions[i]=index%payload.size[i];index=Math.floor(index/payload.size[i]);}
    const dimensions={};
    dims.forEach((dim,i)=>{dimensions[dim.id]=dim.codes[positions[i]]??String(positions[i]);});
    const geo=dimensions.geo||dimensions.GEO||"";
    const period=dimensions.time||dimensions.TIME||"";
    if(geo&&period) rows.push({geographyCode:geo,period,value:Number(value),unit:dimensions.unit||"",dimensions});
  }
  return rows;
}
export async function fetchEurostatHousePriceIndex({geo="RS",fetchImpl=fetch,timeoutMs=20000}={}) {
  const country=String(geo).toUpperCase();
  if(!ALLOWED_GEO.has(country)) throw new Error("EUROSTAT_GEO_NOT_ALLOWED");
  const url=new URL(DATASET,API_ROOT);url.searchParams.set("geo",country);url.searchParams.set("lang","en");
  const response=await fetchImpl(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(timeoutMs)});
  if(!response.ok) throw new Error("EUROSTAT_HTTP_"+response.status);
  const payload=await response.json();const rows=flattenEurostatJsonStat(payload);
  return {source:"Eurostat",dataset:DATASET,datasetUrl:"https://ec.europa.eu/eurostat/databrowser/view/prc_hpi_q/default/table?lang=en",retrievedAt:new Date().toISOString(),geography:country,rows};
}
