import { queryNtpServer, filterNtpSamples } from "./utcua-time-service.js";

export const DEFAULT_UTC_CH_CONTROL_SERVERS = [
  "ntp11.metas.ch",
  "ntp12.metas.ch",
  "ntp13.metas.ch"
];

const MIN_SAMPLES_PER_SERVER = 3;
const MIN_HEALTHY_SERVERS = 2;
const MAX_NETWORK_DELAY_MS = 500;
const MAX_CROSS_SERVER_SPREAD_MS = 100;
const MAX_UNCERTAINTY_MS = 250;

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Independent METAS UTC(CH) monitor.
 * Measurements are diagnostic only: this service never adjusts the host clock
 * and never joins the UTC(UA) time-authority quorum.
 */
export function createUtcChControlService(options = {}) {
  const servers = options.servers ?? (
    process.env.UTC_CH_NTP_SERVERS || DEFAULT_UTC_CH_CONTROL_SERVERS.join(",")
  ).split(",").map(host => host.trim()).filter(Boolean);
  const query = options.query ?? queryNtpServer;
  const samplesPerServer = Math.max(MIN_SAMPLES_PER_SERVER, options.samplesPerServer ?? Number(process.env.UTC_CH_SAMPLES_PER_SERVER || 5));
  const sampleIntervalMs = Math.max(0, options.sampleIntervalMs ?? Number(process.env.UTC_CH_SAMPLE_INTERVAL_MS || 120));
  const refreshMs = options.refreshMs ?? Number(process.env.UTC_CH_REFRESH_MS || 300000);
  const onTimer = options.onTimer ?? (() => {});
  let timer = null;
  let refreshPromise = null;
  let state = {
    status: "NOT_CHECKED",
    authority: "UTC(CH)",
    service: "METAS Swiss national time reference — independent control only",
    role: "INDEPENDENT_CONTROL_NOT_CLOCK_AUTHORITY",
    servers: servers.map(host => ({ host, status: "NOT_CHECKED", sampleCount: 0, acceptedSamples: 0, rejectedSamples: 0 })),
    offsetMs: null,
    delayMs: null,
    jitterMs: null,
    crossServerSpreadMs: null,
    uncertaintyMs: null,
    sampleCount: 0,
    acceptedSamples: 0,
    rejectedSamples: 0,
    checkedAt: null,
    lastSuccessfulCheckAt: null,
    reason: "No UTC(CH) network measurement has been completed in this process."
  };

  async function collectServer(host) {
    const samples = [];
    const errors = [];
    for (let index = 0; index < samplesPerServer; index += 1) {
      try {
        samples.push(await query(host));
      } catch (error) {
        errors.push(String(error?.message || error).slice(0, 240));
      }
      if (index < samplesPerServer - 1 && sampleIntervalMs) {
        await new Promise(resolve => setTimeout(resolve, sampleIntervalMs));
      }
    }
    const filtered = filterNtpSamples(samples);
    const delayMs = median(filtered.accepted.map(sample => sample.delayMs));
    const highDelay = delayMs !== null && delayMs > MAX_NETWORK_DELAY_MS;
    const accepted = highDelay ? [] : filtered.accepted;
    const offsets = accepted.map(sample => sample.offsetMs);
    const strata = accepted.map(sample => sample.stratum).filter(Number.isFinite);
    return {
      host,
      status: accepted.length >= MIN_SAMPLES_PER_SERVER ? "OK" : "DEGRADED",
      stratum: strata.length ? Math.round(median(strata)) : null,
      sampleCount: samples.length + errors.length,
      acceptedSamples: accepted.length,
      rejectedSamples: highDelay ? samples.length + errors.length : filtered.rejected + errors.length,
      offsetMs: accepted.length ? median(offsets) : null,
      delayMs,
      roundTripMs: median(accepted.map(sample => sample.roundTripMs)),
      jitterMs: accepted.length ? filtered.jitterMs : null,
      reason: highDelay ? `Median network delay exceeds ${MAX_NETWORK_DELAY_MS}ms.` : null,
      errors: errors.slice(0, 3)
    };
  }

  async function refresh() {
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      await onTimer("STARTED", { task: "utcch.ntp.refresh" });
      try {
        const results = await Promise.all(servers.map(collectServer));
        const healthy = results.filter(server => server.status === "OK");
        const offsets = healthy.map(server => server.offsetMs);
        const center = median(offsets);
        const spread = offsets.length > 1
          ? Math.max(...offsets.map(offset => Math.abs(offset - center)))
          : null;
        const delay = median(healthy.map(server => server.delayMs));
        const jitter = Math.max(0, ...healthy.map(server => server.jitterMs || 0));
        const uncertainty = healthy.length
          ? Math.ceil((delay || 0) / 2 + jitter + (spread || 0))
          : null;
        const acceptedSamples = healthy.reduce((total, server) => total + server.acceptedSamples, 0);
        const rejectedSamples = results.reduce((total, server) => total + server.rejectedSamples, 0);
        const sampleCount = results.reduce((total, server) => total + server.sampleCount, 0);
        const enoughServers = healthy.length >= MIN_HEALTHY_SERVERS;
        const serversAgree = spread !== null && spread <= MAX_CROSS_SERVER_SPREAD_MS;
        const preciseEnough = uncertainty !== null && uncertainty <= MAX_UNCERTAINTY_MS;
        const synchronized = enoughServers && serversAgree && preciseEnough;
        const checkedAt = new Date().toISOString();
        const reason = synchronized ? null
          : !enoughServers ? `Only ${healthy.length} METAS servers passed; at least ${MIN_HEALTHY_SERVERS} are required for independent cross-checking.`
          : !serversAgree ? `METAS servers disagree by ${Math.round(spread)}ms; maximum accepted spread is ${MAX_CROSS_SERVER_SPREAD_MS}ms.`
          : `Estimated uncertainty ${uncertainty}ms exceeds the ${MAX_UNCERTAINTY_MS}ms acceptance limit.`;
        state = {
          status: synchronized ? "SYNCHRONIZED" : "DEGRADED",
          authority: "UTC(CH)",
          service: "METAS Swiss national time reference — independent control only",
          role: "INDEPENDENT_CONTROL_NOT_CLOCK_AUTHORITY",
          servers: results,
          offsetMs: center === null ? null : Math.round(center * 1000) / 1000,
          delayMs: delay === null ? null : Math.round(delay * 1000) / 1000,
          jitterMs: Math.round(jitter * 1000) / 1000,
          crossServerSpreadMs: spread === null ? null : Math.round(spread * 1000) / 1000,
          uncertaintyMs: uncertainty,
          sampleCount,
          acceptedSamples,
          rejectedSamples,
          checkedAt,
          lastSuccessfulCheckAt: synchronized ? checkedAt : state.lastSuccessfulCheckAt,
          reason
        };
        await onTimer("COMPLETED", { task: "utcch.ntp.refresh", status: state.status, checkedAt, sampleCount, acceptedSamples, rejectedSamples, reason });
        console.info("[UTC_CH_CONTROL]", JSON.stringify(getStatus()));
        return getStatus();
      } catch (error) {
        await onTimer("COMPLETED", { task: "utcch.ntp.refresh", status: "ERROR", error: String(error?.message || error) });
        throw error;
      }
    })().finally(() => { refreshPromise = null; });
    return refreshPromise;
  }

  function getStatus() {
    return { ...state, servers: state.servers.map(server => ({ ...server, errors: [...(server.errors || [])] })) };
  }

  function start() {
    if (timer) return;
    refresh().catch(error => console.error("[UTC_CH_CONTROL_ERROR]", String(error?.message || error)));
    timer = setInterval(() => {
      refresh().catch(error => console.error("[UTC_CH_CONTROL_ERROR]", String(error?.message || error)));
    }, refreshMs);
    timer.unref?.();
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
  }

  return { refresh, getStatus, start, stop };
}
