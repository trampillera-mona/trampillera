import test from "node:test";
import assert from "node:assert/strict";
import { PAYMENT_STATES,allowedPaymentTransitions,assertPaymentTransition } from "../app/payment-core/state-machine.js";
import { validatePaymentIntent } from "../app/payment-core/orchestrator.js";
import { inspectWebhookEnvelope,verifyProviderWebhook } from "../app/payment-core/webhook-gateway.js";
import { transitionPayment } from "../app/payment-core/state-engine.js";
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
test("webhook boundary fails closed without provider verifier",()=>{const body=Buffer.from('{"type":"invoice.paid"}');const e=inspectWebhookEnvelope("btcpay",body,{"x-event-id":"evt-1"});assert.match(e.payloadSha256,/^[a-f0-9]{64}$/);const r=verifyProviderWebhook("btcpay",body,{"x-event-id":"evt-1"});assert.equal(r.verified,false);assert.equal(r.rejectionCode,"VERIFIER_NOT_IMPLEMENTED");assert.throws(()=>inspectWebhookEnvelope("btcpay",Buffer.alloc(0),{"x-event-id":"evt-1"}),{code:"INVALID_WEBHOOK_BODY"});});
