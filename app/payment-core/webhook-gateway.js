import { createHash } from "node:crypto";
import { createProviderWebhookVerifiers } from "../payment-providers/webhook-verifiers.js";
const PROVIDERS=new Set(["btcpay","lnbits","opennode"]);
const verifiedEvidence=new WeakSet();
export function hashWebhookPayload(rawBody){return createHash("sha256").update(rawBody).digest("hex");}
export function inspectWebhookEnvelope(providerId,rawBody,headers={}){
 if(!PROVIDERS.has(providerId)) throw Object.assign(new Error("Unknown webhook provider."),{code:"UNKNOWN_PROVIDER"});
 if(!Buffer.isBuffer(rawBody)||rawBody.length===0||rawBody.length>128*1024) throw Object.assign(new Error("Webhook body must be a non-empty Buffer up to 128 KiB."),{code:"INVALID_WEBHOOK_BODY"});
 const eventId=String(headers["x-event-id"]||headers["webhook-id"]||headers["btcpay-delivery-id"]||"").trim();
 if(!eventId||eventId.length>200) throw Object.assign(new Error("A bounded provider event identifier is required."),{code:"MISSING_WEBHOOK_EVENT_ID"});
 return {providerId,eventId,payloadSha256:hashWebhookPayload(rawBody)};
}
export function isVerifiedWebhookEvidence(value){return Boolean(value&&typeof value==="object"&&verifiedEvidence.has(value));}
export function verifyProviderWebhook(providerId,rawBody,headers,verifiers=createProviderWebhookVerifiers()){
 const envelope=inspectWebhookEnvelope(providerId,rawBody,headers),verifier=verifiers[providerId];
 if(typeof verifier!=="function") return {...envelope,verified:false,rejectionCode:"VERIFIER_NOT_IMPLEMENTED"};
 const verified=verifier(rawBody,headers)===true;
 if(!verified) return {...envelope,verified:false,rejectionCode:"SIGNATURE_INVALID"};
 const evidence=Object.freeze({...envelope,verified:true});
 verifiedEvidence.add(evidence);
 return evidence;
}
