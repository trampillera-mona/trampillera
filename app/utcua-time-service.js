import dgram from "node:dgram";
import { performance } from "node:perf_hooks";

export const DEFAULT_UTC_UA_SERVERS = ["ntp.metrology.kharkov.ua", "ntp1.metrology.kharkov.ua"];

// Independent Swiss national-time control (UTC(CH), METAS).
// These hosts are a separate reference group and are NOT added to the UTC(UA)
// authority quorum. A dedicated control probe must evaluate them independently.
export const DEFAULT_UTC_CH_CONTROL_SERVERS = [
  "ntp11.metas.ch",
  "ntp12.metas.ch",
  "ntp13.metas.ch"
];
const NTP_UNIX_DELTA_SECONDS = 2208988800;
const MIN_ACCEPTED_SAMPLES = 3;
const MAX_NETWORK_DELAY_MS = 500;
const MAX_CROSS_SERVER_SPREAD_MS = 100;
const MAX_UNCERTAINTY_MS = 250;

function readTimestamp(buffer, offset) {
  const seconds = buffer.readUInt32BE(offset);
  const fraction = buffer.readUInt32BE(offset + 4);
  return (seconds - NTP_UNIX_DELTA_SECONDS + fraction / 2 ** 32) * 1000;
}
function writeTimestamp(buffer, offset, unixMs) {
  const ntpMs = unixMs + NTP_UNIX_DELTA_SECONDS * 1000;
  buffer.writeUInt32BE(Math.floor(ntpMs / 1000) >>> 0, offset);
  buffer.writeUInt32BE(Math.floor(((ntpMs % 1000) / 1000) * 2 ** 32) >>> 0, offset + 4);
}
function median(values) {
  const sorted = [...values].sort((a,b) => a-b);
  if (!sorted.length) return null;
  const m = Math.floor(sorted.length/2);
  return sorted.length % 2 ? sorted[m] : (sorted[m-1]+sorted[m])/2;
}

export function calculateNtpSample({t1,t2,t3,t4,roundTripMs}) {
  for (const [key,value] of Object.entries({t1,t2,t3,t4,roundTripMs}))
    if (!Number.isFinite(value)) throw new Error(`Invalid NTP sample value: ${key}`);
  if (t3 < t2) throw new Error("NTP transmit timestamp precedes receive timestamp");
  const serverProcessingMs = t3-t2;
  const delayMs = roundTripMs-serverProcessingMs;
  if (delayMs < -1) throw new Error("Calculated NTP network delay is negative");
  return {offsetMs:((t2-t1)+(t3-t4))/2,delayMs:Math.max(0,delayMs),roundTripMs,serverProcessingMs};
}

export function parseNtpResponse(message, originate, {t1,t4,roundTripMs,host}={}) {
  if (!Buffer.isBuffer(message) || message.length < 48) throw new Error("NTP response is shorter than 48 bytes");
  const leap=(message[0]>>6)&3, version=(message[0]>>3)&7, mode=message[0]&7, stratum=message[1];
  if (leap===3) throw new Error("NTP server reports an unsynchronized clock");
  if (version!==3 && version!==4) throw new Error("Unsupported NTP protocol version");
  if (mode!==4) throw new Error("NTP response mode is not server mode");
  if (stratum<1 || stratum>15) throw new Error("NTP response has an invalid stratum");
  if (!message.subarray(24,32).equals(originate)) throw new Error("NTP originate timestamp mismatch");
  const t2=readTimestamp(message,32), t3=readTimestamp(message,40);
  if (!(t2>0 && t3>0)) throw new Error("NTP response contains invalid timestamps");
  return {host,stratum,leap,version,mode,t1,t2,t3,t4,
    ...calculateNtpSample({t1,t2,t3,t4,roundTripMs}),serverTime:new Date(t3).toISOString()};
}

export function queryNtpServer(host, options={}) {
  const socketFactory=options.socketFactory ?? (()=>dgram.createSocket("udp4"));
  const nowWall=options.nowWall ?? Date.now;
  const nowMono=options.nowMono ?? (()=>performance.now());
  const timeoutMs=options.timeoutMs ?? 3000;
  return new Promise((resolve,reject)=>{
    const socket=socketFactory(), packet=Buffer.alloc(48);
    packet[0]=0x23;
    const t1=nowWall();
    writeTimestamp(packet,40,t1);
    const originate=Buffer.from(packet.subarray(40,48));
    const monoStart=nowMono();
    let settled=false;
    const finish=(error,result)=>{
      if(settled)return;
      settled=true; clearTimeout(timer);
      try{socket.close();}catch{}
      if(error)reject(error);else resolve(result);
    };
    const timer=setTimeout(()=>finish(new Error("NTP query timed out")),timeoutMs);
    socket.on("error",error=>finish(error));
    socket.on("message",message=>{
      const elapsed=Math.max(0,nowMono()-monoStart), t4=t1+elapsed;
      try{finish(null,parseNtpResponse(message,originate,{t1,t4,roundTripMs:elapsed,host}));}
      catch(error){finish(error);}
    });
    socket.send(packet,123,host,error=>{if(error)finish(error);});
  });
}

export function filterNtpSamples(samples) {
  const valid=samples.filter(s=>Number.isFinite(s.offsetMs)&&Number.isFinite(s.delayMs)&&Number.isFinite(s.roundTripMs)&&s.delayMs>=0&&s.roundTripMs>=0);
  if(!valid.length)return {accepted:[],rejected:samples.length,medianOffsetMs:null,jitterMs:null};
  const center=median(valid.map(s=>s.offsetMs));
  const mad=median(valid.map(s=>Math.abs(s.offsetMs-center)))??0;
  const threshold=Math.max(2,mad*3.5);
  const accepted=valid.filter(s=>Math.abs(s.offsetMs-center)<=threshold);
  const acceptedCenter=median(accepted.map(s=>s.offsetMs));
  return {accepted,rejected:samples.length-accepted.length,medianOffsetMs:acceptedCenter,
    jitterMs:accepted.length>1?Math.max(...accepted.map(s=>Math.abs(s.offsetMs-acceptedCenter))):0};
}

export function createUtcUaTimeService(options={}) {
  const servers=options.servers??(process.env.UTC_UA_NTP_SERVERS||DEFAULT_UTC_UA_SERVERS.join(",")).split(",").map(s=>s.trim()).filter(Boolean);
  const query=options.query??queryNtpServer;
  const refreshMs=options.refreshMs??Number(process.env.UTC_UA_REFRESH_MS||300000);
  const samplesPerServer=Math.max(3,options.samplesPerServer??Number(process.env.UTC_UA_SAMPLES_PER_SERVER||5));
  const sampleIntervalMs=Math.max(0,options.sampleIntervalMs??Number(process.env.UTC_UA_SAMPLE_INTERVAL_MS||120));
  let state={status:"DEGRADED",authority:"UTC(UA)",service:"Ukrainian Service of Unified Time and Reference Frequencies",
    servers:servers.map(host=>({host,status:"NOT_CHECKED",sampleCount:0,acceptedSamples:0,rejectedSamples:0})),
    offsetMs:null,delayMs:null,jitterMs:null,uncertaintyMs:null,sampleCount:0,acceptedSamples:0,rejectedSamples:0,
    checkedAt:null,lastSuccessfulSyncAt:null,reason:"No successful NTP synchronization has been confirmed in this process."};
  let refreshPromise=null;

  async function collectServer(host) {
    const samples=[],errors=[];
    for(let i=0;i<samplesPerServer;i++){
      try{samples.push(await query(host));}
      catch(error){errors.push(String(error?.message||error).slice(0,240));}
      if(i<samplesPerServer-1&&sampleIntervalMs)await new Promise(r=>setTimeout(r,sampleIntervalMs));
    }
    const filtered=filterNtpSamples(samples);
    const measuredDelay=median(filtered.accepted.map(s=>s.delayMs));
    const excessiveDelay=measuredDelay!==null&&measuredDelay>MAX_NETWORK_DELAY_MS;
    const accepted=excessiveDelay?[]:filtered.accepted;
    const sampleCount=samples.length+errors.length;
    const strata=accepted.map(s=>s.stratum).filter(Number.isFinite);
    return {host,status:accepted.length>=MIN_ACCEPTED_SAMPLES?"OK":"DEGRADED",
      reason:excessiveDelay?(`Median network delay ${Math.round(measuredDelay)}ms exceeds ${MAX_NETWORK_DELAY_MS}ms`):null,
      stratum:strata.length?Math.round(median(strata)):null,
      sampleCount,acceptedSamples:accepted.length,
      rejectedSamples:excessiveDelay?sampleCount:filtered.rejected+errors.length,
      offsetMs:accepted.length?median(accepted.map(s=>s.offsetMs)):null,
      delayMs:excessiveDelay?measuredDelay:median(accepted.map(s=>s.delayMs)),
      roundTripMs:median(accepted.map(s=>s.roundTripMs)),
      jitterMs:accepted.length?filtered.jitterMs:null,errors:errors.slice(0,3)};
  }

  async function refresh() {
    if(refreshPromise)return refreshPromise;
    refreshPromise=(async()=>{
      const results=await Promise.all(servers.map(collectServer)),good=results.filter(s=>s.status==="OK");
      const checkedAt=new Date().toISOString(),offsets=good.map(s=>s.offsetMs),center=median(offsets);
      const crossSpread=offsets.length>1?Math.max(...offsets.map(v=>Math.abs(v-center))):0;
      const delay=median(good.map(s=>s.delayMs)),jitter=Math.max(0,...good.map(s=>s.jitterMs||0));
      const accepted=good.reduce((n,s)=>n+s.acceptedSamples,0);
      const rejected=results.reduce((n,s)=>n+s.rejectedSamples,0);
      const sampleCount=results.reduce((n,s)=>n+s.sampleCount,0);
      const uncertaintyMs=Math.ceil((delay||0)/2+jitter+crossSpread);
      const sourcesAgree=good.length<2||crossSpread<=MAX_CROSS_SERVER_SPREAD_MS;
      const preciseEnough=uncertaintyMs<=MAX_UNCERTAINTY_MS;
      if(good.length&&accepted>=MIN_ACCEPTED_SAMPLES&&sourcesAgree&&preciseEnough){
        state={status:"SYNCHRONIZED",authority:"UTC(UA)",service:"Ukrainian Service of Unified Time and Reference Frequencies",
          servers:results,offsetMs:Math.round(center*1000)/1000,delayMs:delay===null?null:Math.round(delay*1000)/1000,
          jitterMs:Math.round(Math.max(jitter,crossSpread)*1000)/1000,
          uncertaintyMs,sampleCount,acceptedSamples:accepted,rejectedSamples:rejected,
          checkedAt,lastSuccessfulSyncAt:checkedAt,reason:null};
      }else{
        const reason=!good.length
          ?"No UTC(UA) server passed the sample and network-delay checks."
          :!sourcesAgree
            ?`UTC(UA) sources disagree by ${Math.round(crossSpread)}ms; host system time remains the fallback.`
            :!preciseEnough
              ?`Estimated uncertainty ${uncertaintyMs}ms exceeds the ${MAX_UNCERTAINTY_MS}ms acceptance limit; host system time remains the fallback.`
              :"Fewer than three valid NTP samples were accepted; host system time remains the fallback.";
        state={status:"DEGRADED",authority:"UTC(UA)",service:"Ukrainian Service of Unified Time and Reference Frequencies",
          servers:results,offsetMs:null,delayMs:delay,jitterMs:jitter,uncertaintyMs,
          sampleCount,acceptedSamples:accepted,rejectedSamples:rejected,checkedAt,
          lastSuccessfulSyncAt:state.lastSuccessfulSyncAt,reason};
      }
      return getStatus();
    })().finally(()=>{refreshPromise=null;});
    return refreshPromise;
  }
  function getStatus(){
    const offset=state.status==="SYNCHRONIZED"?state.offsetMs:0;
    return {...state,epochMs:Date.now()+offset,timeSource:state.status==="SYNCHRONIZED"?"UTC(UA) NTP":"HOST_SYSTEM_FALLBACK"};
  }
  function now(){return new Date(getStatus().epochMs);}
  let timer=null;
  function log(status){
    console.info("[UTC_UA_SYNC]",JSON.stringify({status:status.status,timeSource:status.timeSource,offsetMs:status.offsetMs,
      delayMs:status.delayMs,jitterMs:status.jitterMs,uncertaintyMs:status.uncertaintyMs,sampleCount:status.sampleCount,
      acceptedSamples:status.acceptedSamples,rejectedSamples:status.rejectedSamples,checkedAt:status.checkedAt,servers:status.servers}));
  }
  function start(){
    if(timer)return;
    refresh().then(log).catch(e=>console.error("[UTC_UA_SYNC_ERROR]",String(e?.message||e)));
    timer=setInterval(()=>refresh().then(log).catch(e=>console.error("[UTC_UA_SYNC_ERROR]",String(e?.message||e))),refreshMs);
    timer.unref?.();
  }
  function stop(){if(timer)clearInterval(timer);timer=null;}
  return {refresh,getStatus,now,start,stop};
}
