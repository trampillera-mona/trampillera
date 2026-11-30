import test from "node:test";
import assert from "node:assert/strict";
import { PAYMENT_STATES,allowedPaymentTransitions,assertPaymentTransition } from "../app/payment-core/state-machine.js";
import { validatePaymentIntent } from "../app/payment-core/orchestrator.js";
import { inspectWebhookEnvelope,verifyProviderWebhook,isVerifiedWebhookEvidence,hashWebhookPayload } from "../app/payment-core/webhook-gateway.js";
import { transitionPayment } from "../app/payment-core/state-engine.js";
import { receiveWebhook } from "../app/payment-core/webhook-receiver.js";
test("SIMULATED remains separate and cannot become PAID",()=>{assert.ok(PAYMENT_STATES.includes("SIMULATED"));assert.ok(!allowedPaymentTransitions("SIMULATED").includes("PAID"));});
test("PAID rejects caller-supplied boolean claims and accepts only branded verifier evidence",()=>{
 const fake={verified:true,signatureVerified:true,externalEventId:"evt-1",payloadSha256:"a".repeat(64)};
 assert.throws(()=>assertPaymentTransition("PENDING","PAID","WEBHOOK",fake),{code:"PAYMENT_CONFIRMATION_SOURCE_REQUIRED"});
 assert.throws(()=>assertPaymentTransition("PENDING","PAID","RECONCILIATION",{providerVerified:true,providerId:"btcpay",providerReference:"invoice-1"}),{code:"PAYMENT_CONFIRMATION_SOURCE_REQUIRED"});
 assert.throws(()=>assertPaymentTransition("PENDING","PAID","ADMIN",fake),{code:"PAYMENT_CONFIRMATION_SOURCE_REQUIRED"});
 const evidence=verifyProviderWebhook("btcpay",Buffer.from("{}"),{"x-event-id":"evt-1"},{btcpay:()=>true});
 assert.equal(assertPaymentTransition("PENDING","PAID","WEBHOOK",evidence),true);
});
test("state engine rejects verifier evidence if provider, event ID or payload hash differs",async()=>{
 const raw=Buffer.from('{"type":"invoice.paid"}');
 const evidence=verifyProviderWebhook("btcpay",raw,{"x-event-id":"evt-1"},{btcpay:()=>true});
 const pool={connect(){throw new Error("Database must not be reached for mismatched evidence");}};
 for(const mismatch of [
  {providerId:"lnbits",externalEventId:"evt-1",payloadSha256:evidence.payloadSha256},
  {providerId:"btcpay",externalEventId:"evt-2",payloadSha256:evidence.payloadSha256},
  {providerId:"btcpay",externalEventId:"evt-1",payloadSha256:"0".repeat(64)}
 ]) {
  await assert.rejects(transitionPayment(pool,{paymentId:"00000000-0000-0000-0000-000000000001",toStatus:"PAID",source:"WEBHOOK",verification:evidence,...mismatch}),{code:"PAYMENT_CONFIRMATION_SOURCE_REQUIRED"});
 }
});
test("terminal and invalid transitions are rejected",()=>{assert.throws(()=>assertPaymentTransition("PAID","FAILED","WEBHOOK"),{code:"INVALID_PAYMENT_TRANSITION"});assert.throws(()=>assertPaymentTransition("CREATED","REFUNDED","RECONCILIATION"),{code:"INVALID_PAYMENT_TRANSITION"});});
test("intent validation uses integer minor units and strict idempotency",()=>{const good={merchantOrderId:"order-100",idempotencyKey:"checkout-session-123456",providerId:"btcpay",amountMinor:2000,currency:"EUR"};assert.equal(validatePaymentIntent(good).amountMinor,2000);assert.throws(()=>validatePaymentIntent({...good,idempotencyKey:"short"}),{code:"INVALID_IDEMPOTENCY_KEY"});assert.throws(()=>validatePaymentIntent({...good,amountMinor:0}),{code:"INVALID_AMOUNT"});assert.throws(()=>validatePaymentIntent({...good,providerId:"unknown"}),{code:"INVALID_PROVIDER"});});
test("webhook boundary fails closed without provider verifier",()=>{const body=Buffer.from('{"type":"invoice.paid"}');const e=inspectWebhookEnvelope("btcpay",body,{"x-event-id":"evt-1"});assert.match(e.payloadSha256,/^[a-f0-9]{64}$/);const r=verifyProviderWebhook("btcpay",body,{"x-event-id":"evt-1"});assert.equal(r.verified,false);assert.equal(r.rejectionCode,"SIGNATURE_INVALID");assert.throws(()=>inspectWebhookEnvelope("btcpay",Buffer.alloc(0),{"x-event-id":"evt-1"}),{code:"INVALID_WEBHOOK_BODY"});});

test("BTCPay webhook verifier accepts only a matching HMAC-SHA256 signature",async()=>{
 const {createHmac}=await import("node:crypto");
 const {verifyBTCPayWebhook}=await import("../app/payment-providers/webhook-verifiers.js");
 const raw=Buffer.from('{"type":"InvoiceSettled","id":"invoice-1"}');
 const secret="test-btcpay-webhook-secret";
 const signature=createHmac("sha256",secret).update(raw).digest("hex");
 assert.equal(verifyBTCPayWebhook(raw,{"btcpay-sig":signature},{env:{BTCPAY_WEBHOOK_SECRET:secret}}),true);
 assert.equal(verifyBTCPayWebhook(raw,{"btcpay-sig":signature},{env:{BTCPAY_WEBHOOK_SECRET:"wrong-secret"}}),false);
 assert.equal(verifyBTCPayWebhook(raw,{"btcpay-sig":"0".repeat(64)},{env:{BTCPAY_WEBHOOK_SECRET:secret}}),false);
 assert.equal(verifyBTCPayWebhook(raw,{}, {env:{BTCPAY_WEBHOOK_SECRET:secret}}),false);
 assert.equal(verifyBTCPayWebhook(raw,{"btcpay-sig":signature},{env:{}}),false);
});
test("default webhook gateway verifies BTCPay only and fails closed for unimplemented providers",async()=>{
 const {createHmac}=await import("node:crypto");
 const raw=Buffer.from('{"type":"InvoiceSettled","id":"invoice-2"}');
 const signature=createHmac("sha256","btcpay-secret").update(raw).digest("hex");
 const old=process.env.BTCPAY_WEBHOOK_SECRET;
 process.env.BTCPAY_WEBHOOK_SECRET="btcpay-secret";
 try {
  const btcpay=verifyProviderWebhook("btcpay",raw,{"x-event-id":"evt-btcpay-2","btcpay-sig":signature});
  assert.equal(btcpay.verified,true);
  assert.equal(isVerifiedWebhookEvidence(btcpay),true);
  for(const providerId of ["lnbits","opennode"]){
   const result=verifyProviderWebhook(providerId,raw,{"x-event-id":"evt-"+providerId});
   assert.equal(result.verified,false);
   assert.equal(result.rejectionCode,"VERIFIER_NOT_IMPLEMENTED");
   assert.equal(isVerifiedWebhookEvidence(result),false);
  }
 } finally {
  if(old===undefined) delete process.env.BTCPAY_WEBHOOK_SECRET;
  else process.env.BTCPAY_WEBHOOK_SECRET=old;
 }
});


test("content-addressed webhook delivery keys are stable and payload-specific",()=>{
 const first=Buffer.from('{"type":"invoice.paid","id":"one"}');
 const same=Buffer.from('{"type":"invoice.paid","id":"one"}');
 const changed=Buffer.from('{"type":"invoice.paid","id":"two"}');
 const key=raw=>"sha256:"+hashWebhookPayload(raw);
 assert.equal(key(first),key(same));
 assert.notEqual(key(first),key(changed));
 assert.match(key(first),/^sha256:[a-f0-9]{64}$/);
});


test("webhook receiver stores only verified receipt metadata and never changes payment state",async()=>{
 const raw=Buffer.from('{"type":"InvoiceSettled","id":"invoice-3"}');
 const calls=[];
 const pool={async query(sql,params){calls.push({sql,params});return {rowCount:1,rows:[{id:1}]};}};
 const result=await receiveWebhook(pool,{providerId:"btcpay",rawBody:raw,headers:{"btcpay-sig":"synthetic"},verifiers:{btcpay:()=>true}});
 assert.equal(result.accepted,true);
 assert.equal(result.verification,"VERIFIED");
 assert.equal(result.inboxStatus,"RECEIVED");
 assert.equal(result.paymentStateChanged,false);
 assert.equal(result.processing,"NOT_IMPLEMENTED");
 assert.match(calls[0].sql,/INSERT INTO payment_webhook_inbox/);
 assert.doesNotMatch(calls[0].sql,/payment_intents|UPDATE/);
 assert.equal(calls[0].params[3],true);
});
test("webhook receiver quarantines unsupported signatures and reports duplicate deliveries",async()=>{
 const raw=Buffer.from('{"event":"test"}');
 let count=0;
 const pool={async query(){count++;return {rowCount:count===1?1:0,rows:[]};}};
 const first=await receiveWebhook(pool,{providerId:"lnbits",rawBody:raw});
 const second=await receiveWebhook(pool,{providerId:"lnbits",rawBody:raw});
 assert.equal(first.accepted,false);
 assert.equal(first.verification,"REJECTED");
 assert.equal(first.inboxStatus,"REJECTED");
 assert.equal(second.duplicate,true);
 assert.equal(second.paymentStateChanged,false);
 await assert.rejects(receiveWebhook(pool,{providerId:"unknown",rawBody:raw}),{code:"UNKNOWN_PROVIDER"});
});


test("webhook receiver records a bounded opaque JSON event type without interpreting it",async()=>{
 const raw=Buffer.from('{"type":"InvoiceSettled","data":{"invoiceId":"invoice-3"}}');
 const calls=[];
 const pool={async query(sql,params){calls.push({sql,params});return {rowCount:1,rows:[{id:2}]};}};
 const result=await receiveWebhook(pool,{providerId:"btcpay",rawBody:raw,verifiers:{btcpay:()=>true}});
 assert.equal(result.eventType,"InvoiceSettled");
 assert.equal(result.inboxStatus,"RECEIVED");
 assert.match(calls[0].sql,/event_type/);
 assert.equal(calls[0].params[6],"InvoiceSettled");
 assert.doesNotMatch(calls[0].sql,/payment_intents|UPDATE/);
});
test("webhook receiver rejects malformed JSON even when its signature verifies",async()=>{
 const raw=Buffer.from("{not-json");
 const calls=[];
 const pool={async query(sql,params){calls.push(params);return {rowCount:1,rows:[]};}};
 const result=await receiveWebhook(pool,{providerId:"btcpay",rawBody:raw,verifiers:{btcpay:()=>true}});
 assert.equal(result.accepted,false);
 assert.equal(result.inboxStatus,"REJECTED");
 assert.equal(result.rejectionCode,"INVALID_JSON_ENVELOPE");
 assert.equal(result.paymentStateChanged,false);
 assert.equal(calls[0][3],true);
 assert.equal(calls[0][4],"REJECTED");
});

test("a verified webhook from one provider cannot mark another provider intent as PAID", async () => {
  const raw = Buffer.from('{"type":"InvoiceSettled","id":"btcpay-invoice"}');
  const evidence = verifyProviderWebhook("btcpay", raw, { "x-event-id": "evt-cross-provider" }, { btcpay: () => true });
  const sqlCalls = [];
  const client = {
    async query(sql, params) {
      sqlCalls.push({ sql, params });
      if (sql === "BEGIN" || sql === "ROLLBACK" || sql === "COMMIT") {
        return { rowCount: 0, rows: [] };
      }
      if (sql.startsWith("SELECT * FROM payment_intents")) {
        return { rowCount: 1, rows: [{ id: "payment-lnbits", provider_id: "lnbits", status: "PENDING" }] };
      }
      throw new Error("No payment-event lookup or write query is expected for a provider mismatch.");
    },
    release() {}
  };
  const pool = { connect: async () => client };
  await assert.rejects(
    transitionPayment(pool, {
      paymentId: "payment-lnbits",
      toStatus: "PAID",
      source: "WEBHOOK",
      externalEventId: evidence.eventId,
      providerId: evidence.providerId,
      payloadSha256: evidence.payloadSha256,
      verification: evidence
    }),
    { code: "PAYMENT_PROVIDER_MISMATCH" }
  );
  assert.equal(sqlCalls.some(({ sql }) => sql.startsWith("UPDATE payment_intents")), false);
  assert.equal(sqlCalls.some(({ sql }) => sql.startsWith("INSERT INTO payment_events")), false);
});
