export const PAYMENT_STATES = Object.freeze(["CREATED","PENDING","PROCESSING","PAID","FAILED","EXPIRED","CANCELLED","UNKNOWN","SIMULATED","PARTIALLY_PAID","REFUND_PENDING","REFUNDED","PARTIALLY_REFUNDED"]);
const TRANSITIONS = Object.freeze({
 CREATED:["PENDING","CANCELLED","FAILED","UNKNOWN"],
 PENDING:["PROCESSING","PAID","FAILED","EXPIRED","CANCELLED","UNKNOWN","PARTIALLY_PAID"],
 PROCESSING:["PAID","FAILED","UNKNOWN","PARTIALLY_PAID"],
 UNKNOWN:["PENDING","PROCESSING","PAID","FAILED","EXPIRED","CANCELLED","PARTIALLY_PAID"],
 PAID:["REFUND_PENDING"], PARTIALLY_PAID:["PAID","REFUND_PENDING","UNKNOWN"],
 REFUND_PENDING:["REFUNDED","PARTIALLY_REFUNDED","PAID","UNKNOWN"],
 PARTIALLY_REFUNDED:["REFUND_PENDING","REFUNDED"],
 FAILED:[], EXPIRED:[], CANCELLED:[], SIMULATED:[], REFUNDED:[]
});
export function canTransitionPayment(from,to){return Boolean(TRANSITIONS[from]?.includes(to));}
export function assertPaymentTransition(from,to,source){
 if(!PAYMENT_STATES.includes(from)||!PAYMENT_STATES.includes(to)) throw Object.assign(new Error("Unknown payment state."),{code:"INVALID_PAYMENT_STATE"});
 if(!canTransitionPayment(from,to)) throw Object.assign(new Error(`Payment transition ${from} -> ${to} is not allowed.`),{code:"INVALID_PAYMENT_TRANSITION"});
 if(to==="PAID"&&!["WEBHOOK","RECONCILIATION"].includes(source)) throw Object.assign(new Error("PAID requires a verified provider event or reconciliation source."),{code:"PAYMENT_CONFIRMATION_SOURCE_REQUIRED"});
 return true;
}
export function allowedPaymentTransitions(from){return [...(TRANSITIONS[from]||[])];}
