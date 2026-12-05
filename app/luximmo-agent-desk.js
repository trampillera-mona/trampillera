const asyncRoute=(fn)=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const clean=(v,max=500)=>typeof v==="string"?v.trim().slice(0,max):"";
const FIELDS=new Set(["title","location","market","price","currency","area","listingUrl","listingStatus","sourceChecked","agentName","agentEmail","responseDate","agentResponse","entryStatus","entryEvidence","studioStatus","studioEvidence","viewStatus","viewEvidence","documentEvidence","inspectionNotes","humanReviewed"]);
const STATUSES=new Set(["UNKNOWN","AGENT_STATED","DOCUMENTED","NOT_PRESENT"]);
function normalizeRecord(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return null;
 const out={};
 for(const key of FIELDS){
  const value=raw[key];
  if(key==="humanReviewed"){out[key]=value===true;continue;}
  if(value===undefined||value===null){out[key]="";continue;}
  if(typeof value!=="string"&&typeof value!=="number")return null;
  out[key]=String(value).trim();
  if(out[key].length>(key==="agentResponse"||key==="inspectionNotes"?8000:key.endsWith("Evidence")||key==="listingUrl"?2048:500))return null;
 }
 if(!out.title||!out.location||!out.listingUrl)return null;
 if(!["ACTIVE","PENDING","SOLD","WITHDRAWN","UNKNOWN"].includes(out.listingStatus))return null;
 for(const key of ["entryStatus","studioStatus","viewStatus"])if(!STATUSES.has(out[key]))return null;
 for(const key of ["listingUrl","entryEvidence","studioEvidence","viewEvidence","documentEvidence"]){
  if(!out[key])continue;
  try{const u=new URL(out[key]);if(!["http:","https:"].includes(u.protocol)||u.username||u.password)return null;}catch{return null;}
 }
 if(out.price!==""&&(!Number.isFinite(Number(out.price))||Number(out.price)<0))return null;
 if(out.area!==""&&(!Number.isFinite(Number(out.area))||Number(out.area)<=0))return null;
 if(out.agentEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.agentEmail))return null;
 return out;
}
export function createLuximmoAgentDeskRouter(express,pool,requireAdmin){
 const router=express.Router();
 router.use(requireAdmin);
 router.get("/records",asyncRoute(async(_req,res)=>{
  const r=await pool.query("SELECT id,payload,created_at,updated_at FROM luximmo_agent_dossiers ORDER BY updated_at DESC LIMIT 500");
  res.set("Cache-Control","no-store");
  res.json({items:r.rows.map(x=>({...x.payload,id:x.id,createdAt:x.created_at,updatedAt:x.updated_at}))});
 }));
 router.post("/records",asyncRoute(async(req,res)=>{
  const id=clean(req.body?.id,80),record=normalizeRecord(req.body?.record);
  if(!/^LXM-[A-Z0-9-]{6,64}$/.test(id)||!record)return res.status(400).json({error:"Invalid dossier ID or record payload."});
  const client=await pool.connect();
  try{
   await client.query("BEGIN");
   const exists=await client.query("SELECT id FROM luximmo_agent_dossiers WHERE id=$1 FOR UPDATE",[id]);
   if(exists.rowCount){await client.query("ROLLBACK");return res.status(409).json({error:"Dossier already exists; use PUT to update it."});}
   const saved=await client.query("INSERT INTO luximmo_agent_dossiers(id,payload,created_by) VALUES($1,$2::jsonb,$3) RETURNING id,payload,created_at,updated_at",[id,JSON.stringify(record), "admin"]);
   await client.query("INSERT INTO luximmo_agent_dossier_history(dossier_id,event_type,snapshot,actor) VALUES($1,'CREATED',$2::jsonb,'admin')",[id,JSON.stringify(record)]);
   await client.query("INSERT INTO audit_events(action,entity_type,entity_key,details,actor) VALUES('LUXIMMO_AGENT_DOSSIER_CREATED','property_dossier',$1,'Agent Response Desk record created','admin')",[id]);
   await client.query("COMMIT");
   res.status(201).json({item:{...saved.rows[0].payload,id:saved.rows[0].id,createdAt:saved.rows[0].created_at,updatedAt:saved.rows[0].updated_at}});
  }catch(error){await client.query("ROLLBACK");throw error}finally{client.release()}
 }));
 router.put("/records/:id",asyncRoute(async(req,res)=>{
  const id=clean(req.params.id,80),record=normalizeRecord(req.body?.record);
  if(!/^LXM-[A-Z0-9-]{6,64}$/.test(id)||!record)return res.status(400).json({error:"Invalid dossier ID or record payload."});
  const client=await pool.connect();
  try{
   await client.query("BEGIN");
   const saved=await client.query("UPDATE luximmo_agent_dossiers SET payload=$2::jsonb,updated_at=NOW() WHERE id=$1 RETURNING id,payload,created_at,updated_at",[id,JSON.stringify(record)]);
   if(!saved.rowCount){await client.query("ROLLBACK");return res.status(404).json({error:"Dossier not found."});}
   await client.query("INSERT INTO luximmo_agent_dossier_history(dossier_id,event_type,snapshot,actor) VALUES($1,'UPDATED',$2::jsonb,'admin')",[id,JSON.stringify(record)]);
   await client.query("INSERT INTO audit_events(action,entity_type,entity_key,details,actor) VALUES('LUXIMMO_AGENT_DOSSIER_UPDATED','property_dossier',$1,'Agent Response Desk record updated','admin')",[id]);
   await client.query("COMMIT");
   res.json({item:{...saved.rows[0].payload,id:saved.rows[0].id,createdAt:saved.rows[0].created_at,updatedAt:saved.rows[0].updated_at}});
  }catch(error){await client.query("ROLLBACK");throw error}finally{client.release()}
 }));
 router.delete("/records/:id",asyncRoute(async(req,res)=>{
  const id=clean(req.params.id,80);
  if(!/^LXM-[A-Z0-9-]{6,64}$/.test(id))return res.status(400).json({error:"Invalid dossier ID."});
  const client=await pool.connect();
  try{
   await client.query("BEGIN");
   const found=await client.query("SELECT payload FROM luximmo_agent_dossiers WHERE id=$1 FOR UPDATE",[id]);
   if(!found.rowCount){await client.query("ROLLBACK");return res.status(404).json({error:"Dossier not found."});}
   await client.query("INSERT INTO luximmo_agent_dossier_history(dossier_id,event_type,snapshot,actor) VALUES($1,'DELETED',$2::jsonb,'admin')",[id,JSON.stringify(found.rows[0].payload)]);
   await client.query("INSERT INTO audit_events(action,entity_type,entity_key,details,actor) VALUES('LUXIMMO_AGENT_DOSSIER_DELETED','property_dossier',$1,'Agent Response Desk record deleted','admin')",[id]);
   await client.query("DELETE FROM luximmo_agent_dossiers WHERE id=$1",[id]);
   await client.query("COMMIT");
   res.json({ok:true,id});
  }catch(error){await client.query("ROLLBACK");throw error}finally{client.release()}
 }));
 return router;
}
