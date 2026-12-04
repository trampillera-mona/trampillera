import { createLuximmoPermissionMiddleware } from "./access-control.js";
import { fetchEurostatHousePriceIndex } from "./adapters/eurostat.js";
import { fetchOsmContext } from "./adapters/osm.js";
const asyncRoute=(fn)=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const clean=(v,max=120)=>typeof v==="string"?v.trim().slice(0,max):"";
export function createLuximmoPlatformRouter(express,pool,requireAdmin){
 const router=express.Router();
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
 router.get("/sources",requirePermission("source.read"),asyncRoute(async(_req,res)=>{
  const r=await pool.query("SELECT source_key,display_name,source_type,access_model,endpoint,documentation_url,status,rights_status,refresh_interval_hours,last_success_at,last_attempt_at,last_error,metadata FROM luximmo_source_registry ORDER BY source_type,display_name");
  res.set("Cache-Control","no-store");res.json({items:r.rows});
 }));
 router.get("/market",asyncRoute(async(req,res)=>{
  const geo=clean(req.query.geo,8).toUpperCase();const limit=Math.min(500,Math.max(1,Number(req.query.limit)||100));
  const args=[];let where="";
  if(geo){args.push(geo);where="WHERE geography_code=$1";}
  args.push(limit);
  const sql="SELECT m.indicator_key,m.geography_code,m.geography_name,m.period,m.value,m.unit,m.price_basis,m.methodology,m.observation_flags,m.source_updated_at,m.retrieved_at FROM luximmo_market_observations m JOIN luximmo_source_registry s ON s.id=m.source_id WHERE s.access_model='OPEN' AND s.rights_status='APPROVED' "+(geo?"AND m.geography_code=$1 ":"")+"ORDER BY m.period DESC,m.id DESC LIMIT $"+args.length;
  const r=await pool.query(sql,args);
  res.json({items:r.rows,notice:"Official statistical index observations are not listing prices or individual transaction records."});
 }));
 router.get("/spatial/context",asyncRoute(async(req,res)=>{
  const south=Number(req.query.south),west=Number(req.query.west),north=Number(req.query.north),east=Number(req.query.east);
  if(![south,west,north,east].every(Number.isFinite)||south>=north||west>=east||north-south>3||east-west>3)return res.status(400).json({error:"A valid bounding box of at most 3 degrees is required."});
  const r=await pool.query("SELECT f.feature_type,f.name,f.latitude,f.longitude,f.properties,f.retrieved_at FROM luximmo_spatial_features f JOIN luximmo_source_registry s ON s.id=f.source_id WHERE s.access_model='OPEN' AND s.rights_status='APPROVED' AND f.latitude BETWEEN $1 AND $3 AND f.longitude BETWEEN $2 AND $4 ORDER BY f.name LIMIT 2000",[south,west,north,east]);
  res.json({items:r.rows,attribution:"© OpenStreetMap contributors"});
 }));
 router.post("/sync/eurostat-hpi",requirePermission("sync.run"),asyncRoute(async(req,res)=>{
  const geo=clean(req.body?.geo||"RS",2).toUpperCase();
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
