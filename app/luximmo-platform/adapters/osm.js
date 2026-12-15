const OVERPASS_ENDPOINTS = [
 process.env.LUXIMMO_OVERPASS_ENDPOINT,
 "https://overpass.private.coffee/api/interpreter",
 "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
 "https://overpass-api.de/api/interpreter"
].filter(Boolean);
const MAX_AREA_DEGREES=3;
export function validateBoundingBox(input){
 const bbox=Array.isArray(input)?input.map(Number):[];
 if(bbox.length!==4||bbox.some((n)=>!Number.isFinite(n)))throw new Error("OSM_BBOX_INVALID");
 const [south,west,north,east]=bbox;
 if(south< -90||north>90||west< -180||east>180||south>=north||west>=east)throw new Error("OSM_BBOX_OUT_OF_RANGE");
 if(north-south>MAX_AREA_DEGREES||east-west>MAX_AREA_DEGREES)throw new Error("OSM_BBOX_TOO_LARGE");
 return [south,west,north,east];
}
export async function fetchOsmContext({bbox,fetchImpl=fetch,timeoutMs=20000}={}){
 const [south,west,north,east]=validateBoundingBox(bbox);const box=[south,west,north,east].join(",");
 const query='[out:json][timeout:18];(node["amenity"~"^(school|hospital|clinic|university|kindergarten)$"]('+box+');way["amenity"~"^(school|hospital|clinic|university|kindergarten)$"]('+box+');node["public_transport"~"^(station|stop_position)$"]('+box+');node["railway"="station"]('+box+'););out center tags;';
 const errors=[];
 for(const endpoint of OVERPASS_ENDPOINTS){
  try{
   const response=await fetchImpl(endpoint,{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded;charset=UTF-8","accept":"application/json","user-agent":"TRAMPILLERA.REALTY/0.1 (https://trampillera.com)"},body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(timeoutMs)});
   if(!response.ok){
    const error=new Error("OVERPASS_HTTP_"+response.status);
    errors.push(endpoint+":"+error.message);
    if([408,429,500,502,503,504].includes(response.status))continue;
    throw error;
   }
   const responseText=await response.text();let payload;try{payload=JSON.parse(responseText)}catch{throw new Error("OVERPASS_NON_JSON_RESPONSE:"+responseText.slice(0,220).replace(/\\s+/g," "))}if(!Array.isArray(payload.elements))throw new Error("OVERPASS_RESPONSE_INVALID");
   const features=payload.elements.slice(0,5000).map((item)=>({id:String(item.id),type:item.type,name:String(item.tags?.name||item.tags?.["name:en"]||item.tags?.amenity||item.tags?.railway||"Unnamed feature").slice(0,180),latitude:Number(item.lat??item.center?.lat),longitude:Number(item.lon??item.center?.lon),tags:item.tags||{}})).filter((item)=>Number.isFinite(item.latitude)&&Number.isFinite(item.longitude));
   return {source:"OpenStreetMap / Overpass",endpoint,attribution:"© OpenStreetMap contributors",retrievedAt:new Date().toISOString(),bbox:[south,west,north,east],features};
  }catch(error){
   errors.push(endpoint+":"+String(error?.message||error).slice(0,160));
  }
 }
 throw new Error("OVERPASS_ALL_ENDPOINTS_FAILED:"+errors.join("|").slice(0,450));
}
