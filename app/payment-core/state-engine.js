import { assertPaymentTransition } from "./state-machine.js";
export async function transitionPayment(pool,{paymentId,toStatus,source,externalEventId="",payloadSha256="",verification={},details={}}){
 if(!["STATE_ENGINE","WEBHOOK","RECONCILIATION","ADMIN"].includes(source)) throw Object.assign(new Error("Invalid payment transition source."),{code:"INVALID_PAYMENT_SOURCE"});
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  const found=await client.query("SELECT * FROM payment_intents WHERE id=$1 FOR UPDATE",[paymentId]);
  if(!found.rowCount) throw Object.assign(new Error("Payment intent not found."),{code:"PAYMENT_NOT_FOUND"});
  const payment=found.rows[0];
  if(externalEventId){const dup=await client.query("SELECT id FROM payment_events WHERE source=$1 AND external_event_id=$2",[source,externalEventId]);if(dup.rowCount){await client.query("COMMIT");return {item:payment,duplicate:true};}}
  assertPaymentTransition(payment.status,toStatus,source,verification);
  const updated=await client.query("UPDATE payment_intents SET status=$2,updated_at=NOW() WHERE id=$1 RETURNING *",[paymentId,toStatus]);
  await client.query("INSERT INTO payment_events(payment_id,event_type,from_status,to_status,source,external_event_id,payload_sha256,details) VALUES($1,'PAYMENT_STATUS_CHANGED',$2,$3,$4,$5,$6,$7::jsonb)",[paymentId,payment.status,toStatus,source,externalEventId,payloadSha256,JSON.stringify(details)]);
  await client.query("COMMIT");return {item:updated.rows[0],duplicate:false};
 }catch(e){await client.query("ROLLBACK");throw e;}finally{client.release();}
}
