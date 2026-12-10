import { setTimeout as delay } from "node:timers/promises";
import { createUtcUaTimeService } from "../utcua-time-service.js";

const once=process.argv.includes("--once");
const refreshMs=Math.max(30000,Number(process.env.UTC_UA_REFRESH_MS||300000));
const service=createUtcUaTimeService();
let stopping=false;
for(const signal of ["SIGTERM","SIGINT"])process.on(signal,()=>{stopping=true;service.stop();});

console.info("[UTC_UA_PROBE_START]",JSON.stringify({
  authority:"UTC(UA)",
  servers:(process.env.UTC_UA_NTP_SERVERS||"ntp.metrology.kharkov.ua,ntp1.metrology.kharkov.ua").split(","),
  samplesPerServer:Number(process.env.UTC_UA_SAMPLES_PER_SERVER||7),
  sampleIntervalMs:Number(process.env.UTC_UA_SAMPLE_INTERVAL_MS||150),
  execution:once?"ONE_SHOT":"CONTINUOUS",
  refreshMs
}));

async function runProbe(){
  const status=await service.refresh();
  console.info("[UTC_UA_PROBE_RESULT]",JSON.stringify(status));
  return status;
}

if(once){
  try{await runProbe();}
  catch(error){console.error("[UTC_UA_PROBE_ERROR]",String(error?.stack||error));process.exitCode=1;}
}else{
  while(!stopping){
    try{await runProbe();}
    catch(error){console.error("[UTC_UA_PROBE_ERROR]",String(error?.stack||error));}
    if(!stopping)await delay(refreshMs);
  }
}
