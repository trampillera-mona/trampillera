const ACTIVE_CORE_STATES = new Set(["HEALTHY"]);
const KEY_RE = /^[a-z][a-z0-9]*(?:\.[a-z0-9-]+)+$/;
const CAPABILITY_RE = /^[a-z][a-z0-9]*(?:\.[a-z0-9-]+)+$/;

export function resolveCoreCapability({registry,capability,caller,runtimeStates={},now=Date.now()}={}) {
  const rejections=[];
  if (!registry || registry.registryMode!=="DECLARATIVE_READ_ONLY" || !Array.isArray(registry.items)) {
    return {status:"REJECTED",reason:"REGISTRY_UNAVAILABLE",candidates:[],rejections:[{reason:"REGISTRY_UNAVAILABLE"}]};
  }
  if (typeof capability!=="string" || !CAPABILITY_RE.test(capability)) {
    return {status:"REJECTED",reason:"INVALID_CAPABILITY",candidates:[],rejections:[{reason:"INVALID_CAPABILITY"}]};
  }
  if (!caller || typeof caller.id!=="string" || !caller.id.trim()) {
    return {status:"REJECTED",reason:"CALLER_IDENTITY_REQUIRED",candidates:[],rejections:[{reason:"CALLER_IDENTITY_REQUIRED"}]};
  }
  const allowedCoreKeys=new Set(Array.isArray(caller.allowedCoreKeys)?caller.allowedCoreKeys:[]);
  const grantedCapabilities=new Set(Array.isArray(caller.grantedCapabilities)?caller.grantedCapabilities:[]);
  const candidates=[];
  for (const manifest of registry.items) {
    const key=manifest?.metadata?.key;
    if (!KEY_RE.test(key||"") || !(manifest.spec?.capabilities||[]).includes(capability)) continue;
    const runtime=runtimeStates[key]||{};
    const lifecycle=runtime.lifecycle||manifest.spec.lifecycle;
    const reasons=[];
    if (lifecycle!=="HEALTHY" || !ACTIVE_CORE_STATES.has(lifecycle)) reasons.push("CORE_NOT_HEALTHY");
    if (!allowedCoreKeys.has(key)) reasons.push("CALLER_NOT_GRANTED_CORE");
    if (!grantedCapabilities.has(capability)) reasons.push("CALLER_NOT_GRANTED_CAPABILITY");
    const required=manifest.spec?.permissions?.required||[];
    const callerPermissions=new Set(Array.isArray(caller.permissions)?caller.permissions:[]);
    for (const permission of required) if (!callerPermissions.has(permission)) reasons.push("CALLER_MISSING_PERMISSION:"+permission);
    const prohibited=manifest.spec?.permissions?.prohibited||[];
    if (prohibited.includes(capability)) reasons.push("CAPABILITY_PROHIBITED_BY_CORE");
    if (runtime.disabledAt && Number.isFinite(Date.parse(runtime.disabledAt)) && Date.parse(runtime.disabledAt)<=now) reasons.push("CORE_DISABLED");
    if (reasons.length) rejections.push({coreKey:key,reasons});
    else candidates.push({coreKey:key,coreName:manifest.metadata.name,capability,lifecycle});
  }
  if (!candidates.length) {
    return {status:"NO_ELIGIBLE_CORE",reason:"NO_CORE_PASSED_POLICY",capability,candidates,rejections};
  }
  candidates.sort((a,b)=>a.coreKey.localeCompare(b.coreKey));
  return {status:"ELIGIBLE_CANDIDATES",capability,candidates,rejections};
}

export function authorizeCoreCapability({registry,coreKey,capability,caller,runtimeStates={},now=Date.now()}={}) {
  if (!KEY_RE.test(coreKey||"")) return {allowed:false,reason:"INVALID_CORE_KEY"};
  const result=resolveCoreCapability({registry,capability,caller,runtimeStates,now});
  if (result.status!=="ELIGIBLE_CANDIDATES") return {allowed:false,reason:result.reason||"POLICY_REJECTED",details:result};
  const match=result.candidates.find(item=>item.coreKey===coreKey);
  return match?{allowed:true,core:match}:{allowed:false,reason:"CORE_NOT_ELIGIBLE",details:result};
}
