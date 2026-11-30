import { randomUUID } from "node:crypto";
import { paymentProviderIds } from "../payment-providers/registry.js";
const CURRENCIES=new Set(["EUR","USD","RSD","GBP","CHF","CAD","AUD","BTC"]);
export function validatePaymentIntent(input){
 const merchantOrderId=typeof input?.merchantOrderId==="string"?input.merchantOrderId.trim():"";
 const idempotencyKey=typeof input?.idempotencyKey==="string"?input.idempotencyKey.trim():"";
 const providerId=typeof input?.providerId==="string"?input.providerId:"";
 const currency=typeof input?.currency==="string"?input.currency.toUpperCase():"";
 const amountMinor=Number(input?.amountMinor);
 if(!merchantOrderId||merchantOrderId.length>120) throw Object.assign(new Error("merchantOrderId is required (max 120 characters)."),{code:"INVALID_ORDER_ID"});
 if(!/^[A-Za-z0-9._:-]{16,128}$/.test(idempotencyKey)) throw Object.assign(new Error("A 16–128 character idempotencyKey is required."),{code:"INVALID_IDEMPOTENCY_KEY"});
 if(!paymentProviderIds.includes(providerId)) throw Object.assign(new Error("A registered payment provider is required."),{code:"INVALID_PROVIDER"});
 if(!Number.isSafeInteger(amountMinor)||amountMinor<=0) throw Object.assign(new Error("amountMinor must be a positive safe integer."),{code:"INVALID_AMOUNT"});
 if(!CURRENCIES.has(currency)) throw Object.assign(new Error("Currency is not enabled in this phase."),{code:"UNSUPPORTED_CURRENCY"});
 const metadata=input?.metadata&&typeof input.metadata==="object"&&!Array.isArray(input.metadata)?input.metadata:{};
 if(JSON.stringify(metadata).length>2000) throw Object.assign(new Error("metadata exceeds 2000 characters."),{code:"METADATA_TOO_LARGE"});
 return {merchantOrderId,idempotencyKey,providerId,currency,amountMinor,metadata};
}
export async function createPaymentIntent(pool,input){
 const v=validatePaymentIntent(input),client=await pool.connect();
 try{
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1))",[v.idempotencyKey]);
  const old=await client.query("SELECT * FROM payment_intents WHERE idempotency_key=$1 FOR UPDATE",[v.idempotencyKey]);
  if(old.rowCount){const row=old.rows[0];const same=row.merchant_order_id===v.merchantOrderId&&row.provider_id===v.providerId&&Number(row.amount_minor)===v.amountMinor&&row.currency.trim()===v.currency;
   if(!same) throw Object.assign(new Error("Idempotency key was already used with a different payload."),{code:"IDEMPOTENCY_CONFLICT"});
   await client.query("COMMIT");return {item:row,reused:true};}
  const id=randomUUID();
  const inserted=await client.query("INSERT INTO payment_intents(id,merchant_order_id,idempotency_key,provider_id,amount_minor,currency,metadata) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb) RETURNING *",[id,v.merchantOrderId,v.idempotencyKey,v.providerId,v.amountMinor,v.currency,JSON.stringify(v.metadata)]);
  await client.query("INSERT INTO payment_events(payment_id,event_type,to_status,source,details) VALUES($1,'PAYMENT_INTENT_CREATED','CREATED','ORCHESTRATOR',$2::jsonb)",[id,JSON.stringify({providerId:v.providerId,currency:v.currency,amountMinor:v.amountMinor})]);
  await client.query("COMMIT");return {item:inserted.rows[0],reused:false};
 }catch(e){await client.query("ROLLBACK");throw e;}finally{client.release();}
}
