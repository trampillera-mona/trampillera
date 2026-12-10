import dgram from "node:dgram";
import { performance } from "node:perf_hooks";

const DEFAULT_SERVERS = [
  "ntp.metrology.kharkov.ua",
  "ntp1.metrology.kharkov.ua"
];
const NTP_UNIX_DELTA_SECONDS = 2208988800;
const QUERY_TIMEOUT_MS = 2200;

function readTimestamp(buffer, offset) {
  const seconds = buffer.readUInt32BE(offset);
  const fraction = buffer.readUInt32BE(offset + 4);
  return (seconds - NTP_UNIX_DELTA_SECONDS + fraction / 2 ** 32) * 1000;
}

export function queryNtpServer(host, options = {}) {
  const timeoutMs = options.timeoutMs ?? QUERY_TIMEOUT_MS;
  return new Promise((resolve, reject) => {
    const socket = dgram.createSocket("udp4");
    const packet = Buffer.alloc(48);
    packet[0] = 0x23; // LI=0, VN=4, client mode
    const wallStart = Date.now();
    const monoStart = performance.now();
    let settled = false;
    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { socket.close(); } catch {}
      if (error) reject(error); else resolve(result);
    };
    const timer = setTimeout(() => finish(new Error("NTP query timed out")), timeoutMs);
    socket.on("error", error => finish(error));
    socket.on("message", message => {
      const monoEnd = performance.now();
      if (message.length < 48) return finish(new Error("NTP response is shorter than 48 bytes"));
      const mode = message[0] & 0x7;
      const stratum = message[1];
      if (mode !== 4 || stratum === 0 || stratum > 15) return finish(new Error("NTP response is not a valid synchronized server response"));
      const serverTransmitMs = readTimestamp(message, 40);
      const elapsed = monoEnd - monoStart;
      const localMidpoint = wallStart + elapsed / 2;
      const offsetMs = serverTransmitMs - localMidpoint;
      finish(null, { host, stratum, offsetMs, roundTripMs: elapsed, serverTime: new Date(serverTransmitMs).toISOString() });
    });
    socket.send(packet, 123, host, error => { if (error) finish(error); });
  });
}

export function createUtcUaTimeService(options = {}) {
  const servers = options.servers ?? (process.env.UTC_UA_NTP_SERVERS || DEFAULT_SERVERS.join(",")).split(",").map(x => x.trim()).filter(Boolean);
  const query = options.query ?? queryNtpServer;
  const refreshMs = options.refreshMs ?? 5 * 60 * 1000;
  let state = {
    status: "DEGRADED",
    authority: "UTC(UA)",
    service: "Ukrainian Service of Unified Time and Reference Frequencies",
    servers: servers.map(host => ({ host, status: "NOT_CHECKED" })),
    offsetMs: null,
    uncertaintyMs: null,
    checkedAt: null,
    lastSuccessfulSyncAt: null,
    reason: "No successful NTP synchronization has been confirmed in this process."
  };
  let refreshPromise = null;

  async function refresh() {
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      const results = await Promise.all(servers.map(async host => {
        try { return { status: "OK", ...(await query(host)) }; }
        catch (error) { return { host, status: "ERROR", error: String(error?.message || error).slice(0, 240) }; }
      }));
      const good = results.filter(item => item.status === "OK").sort((a,b) => a.roundTripMs - b.roundTripMs);
      const checkedAt = new Date().toISOString();
      if (good.length) {
        const offsets = good.map(x => x.offsetMs).sort((a,b) => a-b);
        const median = offsets.length % 2 ? offsets[(offsets.length-1)/2] : (offsets[offsets.length/2-1]+offsets[offsets.length/2])/2;
        const spread = Math.max(...offsets.map(x => Math.abs(x-median)));
        state = {
          status: "SYNCHRONIZED",
          authority: "UTC(UA)",
          service: "Ukrainian Service of Unified Time and Reference Frequencies",
          servers: results,
          offsetMs: Math.round(median * 1000) / 1000,
          uncertaintyMs: Math.ceil(spread + Math.max(...good.map(x => x.roundTripMs))/2),
          checkedAt,
          lastSuccessfulSyncAt: checkedAt,
          reason: null
        };
      } else {
        state = { ...state, status: "DEGRADED", servers: results, checkedAt, reason: "UTC(UA) NTP servers did not return a valid response; system time remains the fallback." };
      }
      return getStatus();
    })().finally(() => { refreshPromise = null; });
    return refreshPromise;
  }

  function getStatus() {
    const offset = state.status === "SYNCHRONIZED" ? state.offsetMs : 0;
    return { ...state, epochMs: Date.now() + offset, timeSource: state.status === "SYNCHRONIZED" ? "UTC(UA) NTP" : "HOST_SYSTEM_FALLBACK" };
  }

  function now() { return new Date(getStatus().epochMs); }

  let timer = null;
  function logSyncStatus(status) {
    console.info("[UTC_UA_SYNC]", JSON.stringify({
      status: status.status,
      timeSource: status.timeSource,
      offsetMs: status.offsetMs,
      uncertaintyMs: status.uncertaintyMs,
      checkedAt: status.checkedAt,
      servers: status.servers.map(server => ({
        host: server.host,
        status: server.status,
        stratum: server.stratum ?? null,
        roundTripMs: server.roundTripMs ?? null,
        error: server.error ?? null
      }))
    }));
  }

  function start() {
    if (timer) return;
    refresh().then(logSyncStatus).catch(error => {
      console.error("[UTC_UA_SYNC_ERROR]", String(error?.message || error));
    });
    timer = setInterval(() => {
      refresh().then(logSyncStatus).catch(error => {
        console.error("[UTC_UA_SYNC_ERROR]", String(error?.message || error));
      });
    }, refreshMs);
    timer.unref?.();
  }
  function stop() { if (timer) clearInterval(timer); timer = null; }

  return { refresh, getStatus, now, start, stop };
}
