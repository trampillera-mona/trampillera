import { createLuximmoPermissionMiddleware } from "./access-control.js";
import { fetchEurostatHousePriceIndex } from "./adapters/eurostat.js";
import { fetchOsmContext } from "./adapters/osm.js";
import { startLuximmoOpenDataSync } from "./open-data-sync.js";
const asyncRoute=(fn)=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const clean=(v,max=120)=>typeof v==="string"?v.trim().slice(0,max):"";
const normalizeSpatialFeature=(row)=>{
 const p=row.properties&&typeof row.properties==="object"?row.properties:{};
 const rawType=clean(p.amenity||p.healthcare||row.feature_type,80).toLowerCase();
 const categoryMap={school:"EDUCATION_SCHOOL",kindergarten:"EDUCATION_EARLY_YEARS",college:"EDUCATION_HIGHER",university:"EDUCATION_HIGHER",clinic:"HEALTH_CLINIC",hospital:"HEALTH_HOSPITAL",doctors:"HEALTH_PRACTICE",pharmacy:"HEALTH_PHARMACY",dentist:"HEALTH_DENTAL",police:"PUBLIC_SAFETY_POLICE",fire_station:"PUBLIC_SAFETY_FIRE",post_office:"PUBLIC_SERVICE_POST",library:"CULTURE_LIBRARY",community_centre:"CIVIC_COMMUNITY"};
 const category=categoryMap[rawType]||("OTHER_"+rawType.toUpperCase().replace(/[^A-Z0-9]+/g,"_").slice(0,48));
 const rawName=clean(p.name||row.name,300);
 const genericNames=new Set(["school","kindergarten","clinic","hospital","pharmacy","doctors","university","college"]);
 const identityStatus=!rawName||genericNames.has(rawName.toLowerCase())?"GENERIC_OR_MISSING":"NAMED";
 const street=clean(p["addr:street"],180),house=clean(p["addr:housenumber"],40),city=clean(p["addr:city"],120);
 const address=[street,house].filter(Boolean).join(" ")+(city?", "+city:"");
 const website=clean(p.website||p["contact:website"],500),phone=clean(p.phone||p["contact:phone"],100),email=clean(p.email||p["contact:email"],180);
 const missing=[];
 if(identityStatus!=="NAMED")missing.push("NAME");
 if(!street)missing.push("STREET_ADDRESS");
 if(!website)missing.push("WEBSITE");
 if(!phone)missing.push("PHONE");
 const present=[identityStatus==="NAMED",Boolean(street),Boolean(website),Boolean(phone),Boolean(email)].filter(Boolean).length;
 return {...row,normalized:{category,categoryLabel:category.replace(/_/g," ").toLowerCase(),displayName:identityStatus==="NAMED"?rawName:null,identityStatus,address:address||null,city:city||null,website:website||null,phone:phone||null,email:email||null,operator:clean(p.operator,200)||null,qualityScore:Math.round(present/5*100),qualityBasis:"Completeness indicator only; not a verification or positional-accuracy score.",qualityFlags:missing,coordinates:{latitude:row.latitude,longitude:row.longitude,precision:"SOURCE_REPORTED"}},sourceEvidence:{key:row.source_key,name:row.source_name,license:row.source_license,attribution:clean(p.attribution,300)||"© OpenStreetMap contributors",retrievedAt:row.retrieved_at}};
};
export function createLuximmoPlatformRouter(express,pool,requireAdmin){
 const router=express.Router();
 startLuximmoOpenDataSync(pool);
 const requirePermission=createLuximmoPermissionMiddleware(pool,requireAdmin);
 router.get("/status",asyncRoute(async(_req,res)=>{
  const results=await Promise.all([
   pool.query("SELECT status,COUNT(*)::int AS count FROM luximmo_source_registry GROUP BY status"),
   pool.query("SELECT COUNT(*)::int AS count,MAX(retrieved_at) AS latest FROM luximmo_market_observations"),
   pool.query("SELECT COUNT(*)::int AS count,MAX(retrieved_at) AS latest FROM luximmo_spatial_features"),
   pool.query("SELECT COUNT(*)::int AS count FROM luximmo_properties WHERE publication_status='PUBLISHED' AND verification_status IN ('SOURCE_CONFIRMED','DOCUMENT_REVIEWED','INDEPENDENTLY_VERIFIED')"),
   pool.query("SELECT status,COUNT(*)::int AS count FROM luximmo_sync_runs WHERE started_at>NOW()-INTERVAL '30 days' GROUP BY status")
  ]);
  res.set("Cache-Control","no-store");
  res.json({status:"available",scope:"LUXIMMO_DATA_PLATFORM",sources:results[0].rows,marketObservations:results[1].rows[0],spatialFeatures:results[2].rows[0],publishedVerifiedProperties:results[3].rows[0].count,recentSyncRuns:results[4].rows,providerState:"CONNECTED is set only after a successful provider response."});
 }));
 router.get("/roles",requireAdmin,asyncRoute(async(_req,res)=>{
  const r=await pool.query("SELECT role_key,COUNT(*)::int AS permission_count,ARRAY_AGG(permission_key ORDER BY permission_key) AS permissions FROM luximmo_role_permissions GROUP BY role_key ORDER BY role_key");
  res.json({items:r.rows,assignableEmployeeRoles:["data_steward","agency_manager","agent","analyst","media_editor"]});
 }));
 router.get("/roles/assignments",requireAdmin,asyncRoute(async(_req,res)=>{
  const r=await pool.query("SELECT a.id,a.principal_type,a.principal_id,a.tenant_key,a.role_key,a.granted_by,a.expires_at,a.created_at,e.email,e.display_name FROM luximmo_user_role_assignments a LEFT JOIN employees e ON a.principal_type='EMPLOYEE' AND e.id::text=a.principal_id ORDER BY a.created_at DESC LIMIT 200");
  res.json({items:r.rows});
 }));
 router.post("/roles/assign",requireAdmin,asyncRoute(async(req,res)=>{
  const employeeId=Number(req.body?.employeeId),roleKey=clean(req.body?.roleKey,40),tenantKey=clean(req.body?.tenantKey||"platform",80);
  const allowed=new Set(["data_steward","agency_manager","agent","analyst","media_editor"]);
  if(!Number.isSafeInteger(employeeId)||employeeId<1||!allowed.has(roleKey)||!/^[a-z0-9][a-z0-9._-]{1,79}$/.test(tenantKey))return res.status(400).json({error:"Provide a valid employee ID, assignable role and tenant key."});
  const employee=await pool.query("SELECT id,email FROM employees WHERE id=$1 AND active=TRUE",[employeeId]);
  if(!employee.rowCount)return res.status(404).json({error:"Active employee not found."});
  const r=await pool.query("INSERT INTO luximmo_user_role_assignments(principal_type,principal_id,tenant_key,role_key,granted_by) VALUES('EMPLOYEE',$1,$2,$3,'admin') ON CONFLICT(principal_type,principal_id,tenant_key,role_key) DO UPDATE SET expires_at=NULL RETURNING id,principal_type,principal_id,tenant_key,role_key,created_at",[String(employeeId),tenantKey,roleKey]);
  await pool.query("INSERT INTO audit_events(action,entity_type,entity_key,details,actor) VALUES('LUXIMMO_ROLE_ASSIGNED','employee',$1,$2,'admin')",[String(employeeId),"role="+roleKey+"; tenant="+tenantKey]);
  res.status(201).json({item:r.rows[0],employee:employee.rows[0]});
 }));
 router.get("/properties",asyncRoute(async(req,res)=>{
  const country=clean(req.query.country,2).toUpperCase();
  if(country&&!/^[A-Z]{2}$/.test(country))return res.status(400).json({error:"Invalid country code."});
  const limit=Math.min(200,Math.max(1,Number(req.query.limit)||50));
  const r=await pool.query("SELECT public_id,title,property_type,transaction_type,country_code,country_name,region,locality,latitude,longitude,location_precision,asking_price,currency,area_sqm,bedrooms,bathrooms,attributes,verification_status,source_updated_at,updated_at FROM luximmo_properties WHERE publication_status='PUBLISHED' AND verification_status IN ('SOURCE_CONFIRMED','DOCUMENT_REVIEWED','INDEPENDENTLY_VERIFIED') AND rights_status='APPROVED' AND ($1='' OR country_code=$1) ORDER BY updated_at DESC LIMIT $2",[country,limit]);
  res.json({items:r.rows,notice:"Only published records with approved rights and documented review are exposed."});
 }));
 router.post("/properties/import",requirePermission("sync.run"),asyncRoute(async(req,res)=>{
  const sourceKey=clean(req.body?.sourceKey,120);
  const rawItems=req.body?.items;
  if(!sourceKey||!Array.isArray(rawItems)||rawItems.length<1||rawItems.length>100)return res.status(400).json({error:"Provide a sourceKey and between 1 and 100 property records."});
  const tenantKey=req.session?.role==="admin"?clean(req.body?.tenantKey||"platform",80):(req.session?.tenantKey||"platform");
  if(!/^[a-z0-9][a-z0-9._-]{1,79}$/.test(tenantKey))return res.status(400).json({error:"Invalid tenant key."});
  const allowedTransaction=new Set(["SALE","RENT","LEASE","UNKNOWN"]);
  const allowedPrecision=new Set(["EXACT","ROOFTOP","STREET","LOCALITY","APPROXIMATE","HIDDEN","UNKNOWN"]);
  const items=[];
  for(const raw of rawItems){
   const item=raw&&typeof raw==="object"&&!Array.isArray(raw)?raw:{};
   const sourceRecordId=clean(item.source_record_id,240),title=clean(item.title,500);
   const transactionType=clean(item.transaction_type||"UNKNOWN",20).toUpperCase();
   const country=clean(item.country_code,2).toUpperCase();
   const latitude=item.latitude===null||item.latitude===undefined||item.latitude===""?null:Number(item.latitude);
   const longitude=item.longitude===null||item.longitude===undefined||item.longitude===""?null:Number(item.longitude);
   const askingPrice=item.asking_price===null||item.asking_price===undefined||item.asking_price===""?null:Number(item.asking_price);
   const area=item.area_sqm===null||item.area_sqm===undefined||item.area_sqm===""?null:Number(item.area_sqm);
   const currency=clean(item.currency,3).toUpperCase();
   const precision=clean(item.location_precision||"UNKNOWN",20).toUpperCase();
   const sourceUrl=clean(item.source_url,2048);
   let parsedUrl=null;if(sourceUrl){try{parsedUrl=new URL(sourceUrl)}catch{}}
   const attributes=item.attributes&&typeof item.attributes==="object"&&!Array.isArray(item.attributes)?item.attributes:{};
   const media=Array.isArray(item.media)?item.media:[];
   const bedrooms=item.bedrooms===null||item.bedrooms===undefined||item.bedrooms===""?null:Number(item.bedrooms);
   const bathrooms=item.bathrooms===null||item.bathrooms===undefined||item.bathrooms===""?null:Number(item.bathrooms);
   const sourceUpdatedAt=item.source_updated_at?Date.parse(item.source_updated_at):null;
   if(!sourceRecordId||!title||!allowedTransaction.has(transactionType)||(country&&!/^[A-Z]{2}$/.test(country))||
    ((latitude===null)!==(longitude===null))||(latitude!==null&&(!Number.isFinite(latitude)||latitude< -90||latitude>90))||
    (longitude!==null&&(!Number.isFinite(longitude)||longitude< -180||longitude>180))||
    (askingPrice!==null&&(!Number.isFinite(askingPrice)||askingPrice<0||!/^[A-Z]{3}$/.test(currency)))||
    (area!==null&&(!Number.isFinite(area)||area<=0))||(bedrooms!==null&&(!Number.isInteger(bedrooms)||bedrooms<0))||
    (bathrooms!==null&&(!Number.isFinite(bathrooms)||bathrooms<0))||(item.source_updated_at&&!Number.isFinite(sourceUpdatedAt))||
    JSON.stringify(attributes).length>20000||!allowedPrecision.has(precision)||
    (sourceUrl&&(!parsedUrl||!["http:","https:"].includes(parsedUrl.protocol)||parsedUrl.username||parsedUrl.password))||media.length>50){
     return res.status(400).json({error:"A property record failed validation. Check source_record_id, title, transaction type, coordinates, price/currency, area, location precision and media count."});
   }
   const allowedMediaTypes=new Set(["IMAGE","VIDEO","PANORAMA","TOUR_3D","FLOOR_PLAN","DOCUMENT","OTHER"]);
   for(const asset of media){
    if(!asset||typeof asset!=="object"||typeof asset.uri!=="string"||typeof asset.source!=="string"||typeof asset.owner!=="string"||typeof asset.license!=="string"||!allowedMediaTypes.has(clean(asset.media_type||"IMAGE",20).toUpperCase())){
     return res.status(400).json({error:"Each media item requires uri, source, owner and license metadata."});
    }
    let mediaUrl;try{mediaUrl=new URL(asset.uri)}catch{}
    if(!mediaUrl||!["http:","https:"].includes(mediaUrl.protocol)||mediaUrl.username||mediaUrl.password)return res.status(400).json({error:"Media URI must be a valid HTTP(S) URL without embedded credentials."});
   }
   items.push({sourceRecordId,title,transactionType,country,latitude,longitude,askingPrice,area,currency,precision,sourceUrl,
    description:clean(item.description,12000),propertyType:clean(item.property_type||"UNKNOWN",80),countryName:clean(item.country_name,120),
    region:clean(item.region,160),locality:clean(item.locality,160),address:clean(item.address_display,500),
    bedrooms,bathrooms,attributes,media,sourceUpdatedAt:sourceUpdatedAt===null?null:new Date(sourceUpdatedAt).toISOString()});
  }
  const source=await pool.query("SELECT id,status,rights_status FROM luximmo_source_registry WHERE source_key=$1",[sourceKey]);
  if(!source.rowCount||source.rows[0].status==="DISABLED"||source.rows[0].rights_status==="DENIED")return res.status(403).json({error:"Source is not registered or its access/rights state blocks ingestion."});
  const client=await pool.connect();
  try{
   await client.query("BEGIN");const output=[];
   for(const item of items){
    const existing=await client.query("SELECT id,title,asking_price,currency,verification_status,publication_status,rights_status FROM luximmo_properties WHERE tenant_key=$1 AND source_id=$2 AND source_record_id=$3",[tenantKey,source.rows[0].id,item.sourceRecordId]);
    const result=await client.query("INSERT INTO luximmo_properties(tenant_key,source_id,source_record_id,source_url,title,description,property_type,transaction_type,country_code,country_name,region,locality,address_display,latitude,longitude,location_precision,asking_price,currency,area_sqm,bedrooms,bathrooms,attributes,verification_status,publication_status,rights_status,source_updated_at,last_seen_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22::jsonb,'UNVERIFIED','DRAFT','UNCONFIRMED',$23,NOW(),NOW()) ON CONFLICT(tenant_key,source_id,source_record_id) DO UPDATE SET source_url=EXCLUDED.source_url,title=EXCLUDED.title,description=EXCLUDED.description,property_type=EXCLUDED.property_type,transaction_type=EXCLUDED.transaction_type,country_code=EXCLUDED.country_code,country_name=EXCLUDED.country_name,region=EXCLUDED.region,locality=EXCLUDED.locality,address_display=EXCLUDED.address_display,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,location_precision=EXCLUDED.location_precision,asking_price=EXCLUDED.asking_price,currency=EXCLUDED.currency,area_sqm=EXCLUDED.area_sqm,bedrooms=EXCLUDED.bedrooms,bathrooms=EXCLUDED.bathrooms,attributes=EXCLUDED.attributes,source_updated_at=EXCLUDED.source_updated_at,last_seen_at=NOW(),updated_at=NOW() RETURNING id,public_id,title,verification_status,publication_status,rights_status",
     [tenantKey,source.rows[0].id,item.sourceRecordId,item.sourceUrl,item.title,item.description,item.propertyType,item.transactionType,item.country||null,item.countryName,item.region,item.locality,item.address,item.latitude,item.longitude,item.precision,item.askingPrice,item.currency||null,item.area,item.bedrooms,item.bathrooms,JSON.stringify(item.attributes),item.sourceUpdatedAt]);
    const saved=result.rows[0];
    await client.query("INSERT INTO luximmo_property_history(property_id,event_type,before_state,after_state,actor,note) VALUES($1,$2,$3::jsonb,$4::jsonb,$5,$6)",
     [saved.id,existing.rowCount?"SOURCE_REFRESHED":"SOURCE_IMPORTED",JSON.stringify(existing.rows[0]||null),JSON.stringify(saved),req.session?.role==="admin"?"admin":"employee:"+req.session.employeeId,"Source import; record remains UNVERIFIED and DRAFT."]);
    for(const asset of item.media){
     const found=await client.query("SELECT id FROM luximmo_property_media WHERE property_id=$1 AND uri=$2",[saved.id,asset.uri]);
     if(!found.rowCount)await client.query("INSERT INTO luximmo_property_media(property_id,media_type,uri,source,owner,license,date_acquired,usage_rights,metadata) VALUES($1,$2,$3,$4,$5,$6,$7,'UNCONFIRMED',$8::jsonb)",
      [saved.id,clean(asset.media_type||"IMAGE",20).toUpperCase(),asset.uri,clean(asset.source,300),clean(asset.owner,300),clean(asset.license,300),asset.date_acquired||null,JSON.stringify(asset.metadata||{})]);
    }
    output.push(saved);
   }
   await client.query("INSERT INTO audit_events(action,entity_type,entity_key,details,actor) VALUES('LUXIMMO_PROPERTY_BATCH_IMPORTED','property_source',$1,$2,$3)",[sourceKey,"records="+output.length+"; tenant="+tenantKey,req.session?.role==="admin"?"admin":"employee:"+req.session.employeeId]);
   await client.query("COMMIT");
   res.status(202).json({ok:true,sourceKey,tenantKey,imported:output.length,items:output,policy:"All imported records remain UNVERIFIED, DRAFT and UNCONFIRMED rights until a human review."});
  }catch(error){await client.query("ROLLBACK");throw error}
  finally{client.release()}
 }));
 router.get("/sources",requirePermission("source.read"),asyncRoute(async(_req,res)=>{
  const r=await pool.query("SELECT source_key,display_name,source_type,access_model,endpoint,documentation_url,status,rights_status,refresh_interval_hours,last_success_at,last_attempt_at,last_error,metadata FROM luximmo_source_registry ORDER BY source_type,display_name");
  res.set("Cache-Control","no-store");res.json({items:r.rows});
 }));
 router.get("/market",asyncRoute(async(req,res)=>{
  const geo=clean(req.query.geo,8).toUpperCase();const limit=Math.min(500,Math.max(1,Number(req.query.limit)||100));
  const args=[];let where="";
  if(geo){args.push(geo);where="WHERE geography_code=$1";}
  args.push(limit);
  const sql="SELECT m.indicator_key,m.geography_code,m.geography_name,m.period,m.value,m.unit,m.price_basis,m.methodology,m.observation_flags,m.source_updated_at,m.retrieved_at,s.source_key,s.display_name AS source_name,s.documentation_url AS source_documentation_url,m.dimensions->>'source_url' AS source_url FROM luximmo_market_observations m JOIN luximmo_source_registry s ON s.id=m.source_id WHERE ((s.access_model='OPEN' AND s.rights_status='APPROVED') OR (s.source_key='serbia-rgz-quarterly-house-price-index' AND s.access_model='OPEN' AND s.rights_status='UNREVIEWED' AND s.metadata->>'public_statistical_summary'='true')) "+(geo?"AND m.geography_code=$1 ":"")+"ORDER BY m.period DESC,m.id DESC LIMIT $"+args.length;
  const r=await pool.query(sql,args);
  res.json({items:r.rows,notice:"Official statistical index observations are not listing prices or individual transaction records. Serbia RGZ figures are public-source statistical summaries with attribution; reuse rights remain under review."});
 }));
 router.get("/spatial/context",asyncRoute(async(req,res)=>{
  // A missing bbox uses a small Vranje-area default for the first-run test view.
  // Callers can override it with south,west,north,east query parameters.
  const hasBounds=["south","west","north","east"].some(k=>req.query[k]!==undefined);
  const defaults={south:42.50,west:21.80,north:42.60,east:22.00};
  const bounds=hasBounds?{
   south:Number(req.query.south),west:Number(req.query.west),
   north:Number(req.query.north),east:Number(req.query.east)
  }:defaults;
  const {south,west,north,east}=bounds;
  if(![south,west,north,east].every(Number.isFinite)||south>=north||west>=east||north-south>3||east-west>3)
   return res.status(400).json({error:"A valid bounding box is required. Supply south, west, north and east; each span must be at most 3 degrees.",example:"?south=42.50&west=21.80&north=42.60&east=22.00"});
  const r=await pool.query("SELECT f.feature_type,f.name,f.latitude,f.longitude,f.properties,f.retrieved_at,s.source_key,s.display_name AS source_name,s.metadata->>'license' AS source_license FROM luximmo_spatial_features f JOIN luximmo_source_registry s ON s.id=f.source_id WHERE s.access_model='OPEN' AND s.rights_status='APPROVED' AND s.status='CONNECTED' AND f.latitude BETWEEN $1 AND $3 AND f.longitude BETWEEN $2 AND $4 ORDER BY f.name LIMIT 2000",[south,west,north,east]);
  const items=r.rows.map(normalizeSpatialFeature);
  const categoryCounts={};const identityCounts={NAMED:0,GENERIC_OR_MISSING:0};
  for(const item of items){categoryCounts[item.normalized.category]=(categoryCounts[item.normalized.category]||0)+1;identityCounts[item.normalized.identityStatus]++}
  res.json({items,bbox:{south,west,north,east},bboxMode:hasBounds?"REQUESTED":"DEFAULT_VRANJE",count:r.rowCount,summary:{categoryCounts,identityCounts,averageCompletenessScore:items.length?Math.round(items.reduce((sum,item)=>sum+item.normalized.qualityScore,0)/items.length):0,qualityScoreMeaning:"Metadata completeness only; it does not establish source truth, current operating status or coordinate accuracy."},attribution:"Per-feature source attribution and licence are included in each item's properties and source metadata."});
 }));
 router.post("/sync/eurostat-hpi",requirePermission("sync.run"),asyncRoute(async(req,res)=>{
  const geo=clean(req.body?.geo||"LU",2).toUpperCase();
  const source=await pool.query("SELECT id FROM luximmo_source_registry WHERE source_key='eurostat-prc-hpi-q'");
  if(!source.rowCount)return res.status(503).json({error:"EUROSTAT_SOURCE_NOT_REGISTERED"});
  const sourceId=source.rows[0].id;const run=await pool.query("INSERT INTO luximmo_sync_runs(source_id,run_type,status) VALUES($1,'EUROSTAT_HPI','RUNNING') RETURNING id",[sourceId]);
  try{
   const result=await fetchEurostatHousePriceIndex({geo});let written=0;
   for(const row of result.rows){
    await pool.query("INSERT INTO luximmo_market_observations(source_id,indicator_key,geography_code,geography_name,period,value,unit,price_basis,methodology,observation_flags,dimensions,source_updated_at) VALUES($1,'HOUSE_PRICE_INDEX',$2,$2,$3,$4,$5,'INDEX','Eurostat quarterly house price index; not a per-square-metre price or individual sale price.',$6,$7::jsonb,NULL) ON CONFLICT(source_id,indicator_key,geography_code,period,dimensions) DO UPDATE SET value=EXCLUDED.value,unit=EXCLUDED.unit,observation_flags=EXCLUDED.observation_flags,retrieved_at=NOW()",
     [sourceId,row.geographyCode,row.period,row.value,row.unit,clean(row.dimensions.obs_status||"",40),JSON.stringify(row.dimensions)]);
    written++;
   }
   await pool.query("UPDATE luximmo_sync_runs SET status='SUCCEEDED',records_seen=$2,records_written=$3,finished_at=NOW() WHERE id=$1",[run.rows[0].id,result.rows.length,written]);
   await pool.query("UPDATE luximmo_source_registry SET status='CONNECTED',last_attempt_at=NOW(),last_success_at=NOW(),last_error='',updated_at=NOW() WHERE id=$1",[sourceId]);
   res.json({ok:true,runId:run.rows[0].id,source:result.source,dataset:result.dataset,geo,recordsSeen:result.rows.length,recordsWritten:written,retrievedAt:result.retrievedAt,classification:"OFFICIAL_HOUSE_PRICE_INDEX_NOT_TRANSACTION_LEVEL"});
  }catch(error){
   await pool.query("UPDATE luximmo_sync_runs SET status='FAILED',error_code=$2,error_message=$3,finished_at=NOW() WHERE id=$1",[run.rows[0].id,String(error.message||"SYNC_FAILED").slice(0,80),String(error.message||"").slice(0,500)]);
   await pool.query("UPDATE luximmo_source_registry SET status='DEGRADED',last_attempt_at=NOW(),last_error=$2,updated_at=NOW() WHERE id=$1",[sourceId,String(error.message||"").slice(0,500)]);
   throw error;
  }
 }));
 router.post("/sync/osm-context",requirePermission("sync.run"),asyncRoute(async(req,res)=>{
  const source=await pool.query("SELECT id FROM luximmo_source_registry WHERE source_key='osm-overpass-context'");
  if(!source.rowCount)return res.status(503).json({error:"OSM_SOURCE_NOT_REGISTERED"});
  const sourceId=source.rows[0].id;const run=await pool.query("INSERT INTO luximmo_sync_runs(source_id,run_type,status) VALUES($1,'OSM_CONTEXT','RUNNING') RETURNING id",[sourceId]);
  try{
   const result=await fetchOsmContext({bbox:req.body?.bbox});let written=0;
   for(const feature of result.features){
    await pool.query("INSERT INTO luximmo_spatial_features(source_id,feature_key,feature_type,name,latitude,longitude,properties) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb) ON CONFLICT(source_id,feature_key) DO UPDATE SET feature_type=EXCLUDED.feature_type,name=EXCLUDED.name,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,properties=EXCLUDED.properties,retrieved_at=NOW()",
     [sourceId,feature.type+":"+feature.id,feature.tags.amenity||feature.tags.public_transport||feature.tags.railway||"osm_feature",feature.name,feature.latitude,feature.longitude,JSON.stringify(feature.tags)]);
    written++;
   }
   await pool.query("UPDATE luximmo_sync_runs SET status='SUCCEEDED',records_seen=$2,records_written=$3,finished_at=NOW() WHERE id=$1",[run.rows[0].id,result.features.length,written]);
   await pool.query("UPDATE luximmo_source_registry SET status='CONNECTED',last_attempt_at=NOW(),last_success_at=NOW(),last_error='',updated_at=NOW() WHERE id=$1",[sourceId]);
   res.json({ok:true,runId:run.rows[0].id,recordsSeen:result.features.length,recordsWritten:written,attribution:result.attribution,bbox:result.bbox,retrievedAt:result.retrievedAt});
  }catch(error){
   await pool.query("UPDATE luximmo_sync_runs SET status='FAILED',error_code=$2,error_message=$3,finished_at=NOW() WHERE id=$1",[run.rows[0].id,String(error.message||"SYNC_FAILED").slice(0,80),String(error.message||"").slice(0,500)]);
   await pool.query("UPDATE luximmo_source_registry SET status='DEGRADED',last_attempt_at=NOW(),last_error=$2,updated_at=NOW() WHERE id=$1",[sourceId,String(error.message||"").slice(0,500)]);
   throw error;
  }
 }));
 router.get("/sync/runs",requirePermission("audit.read"),asyncRoute(async(_req,res)=>{
  const r=await pool.query("SELECT r.id,s.source_key,r.run_type,r.status,r.records_seen,r.records_written,r.error_code,r.error_message,r.started_at,r.finished_at FROM luximmo_sync_runs r LEFT JOIN luximmo_source_registry s ON s.id=r.source_id ORDER BY r.started_at DESC LIMIT 100");
  res.json({items:r.rows});
 }));
 return router;
}
