const OVERPASS_ENDPOINT="https://overpass-api.de/api/interpreter";
const MAX_AREA_DEGREES=3;
export function validateBoundingBox(input){
 const bbox=Array.isArray(input)?input.map(Number):[];
 if(bbox.length!==4||bbox.some((n)=>!Number.isFinite(n)))throw new Error("OSM_BBOX_INVALID");
 const [south,west,north,east]=bbox;
 if(south< -90||north>90||west< -180||east>180||south>=north||west>=east)throw new Error("OSM_BBOX_OUT_OF_RANGE");
 if(north-south>MAX_AREA_DEGREES||east-west>MAX_AREA_DEGREES)throw new Error("OSM_BBOX_TOO_LARGE");
 return [south,west,north,east];
}
export async function fetchOsmContext({bbox,fetchImpl=fetch,timeoutMs=25000}={}){
 const [south,west,north,east]=validateBoundingBox(bbox);const box=[south,west,north,east].join(",");
 const query='[out:json][timeout:20];(node["amenity"~"^(school|hospital|clinic|university|kindergarten)$"]('+box+');way["amenity"~"^(school|hospital|clinic|university|kindergarten)$"]('+box+');node["public_transport"~"^(station|stop_position)$"]('+box+');node["railway"="station"]('+box+'););out center tags;';
 const response=await fetchImpl(OVERPASS_ENDPOINT,{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded;charset=UTF-8","accept":"application/json"},body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(timeoutMs)});
 if(!response.ok)throw new Error("OVERPASS_HTTP_"+response.status);
 const payload=await response.json();if(!Array.isArray(payload.elements))throw new Error("OVERPASS_RESPONSE_INVALID");
 const features=payload.elements.slice(0,5000).map((item)=>({id:String(item.id),type:item.type,name:String(item.tags?.name||item.tags?.["name:en"]||item.tags?.amenity||item.tags?.railway||"Unnamed feature").slice(0,180),latitude:Number(item.lat??item.center?.lat),longitude:Number(item.lon??item.center?.lon),tags:item.tags||{}})).filter((item)=>Number.isFinite(item.latitude)&&Number.isFinite(item.longitude));
 return {source:"OpenStreetMap / Overpass",attribution:"© OpenStreetMap contributors",retrievedAt:new Date().toISOString(),bbox:[south,west,north,east],features};
}
