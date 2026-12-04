import { spawn } from "node:child_process";
import crypto from "node:crypto";

const MAX_PAYLOAD_BYTES = 200 * 1024;
const MAX_QUEUE = 4;
const MAX_HISTORY = 20;
const MAX_OUTPUT_BYTES = 1024 * 1024;
const JOB_TIMEOUT_MS = 25_000;

export function createLuximmoIngestionService({ workerPath, spawnProcess = spawn } = {}) {
  if (!workerPath) throw new TypeError("workerPath is required");
  const jobs = new Map();
  const queue = [];
  let active = null;
  let stopped = false;

  const publicJob = (job) => ({
    id: job.id, status: job.status, createdAt: job.createdAt,
    startedAt: job.startedAt || null, finishedAt: job.finishedAt || null,
    sourceName: job.context.sourceName || "", sourceUrl: job.context.sourceUrl || "",
    error: job.error || null, result: job.result || null
  });
  const trimHistory = () => {
    const finished = [...jobs.values()].filter(job => ["COMPLETED","FAILED"].includes(job.status));
    while (finished.length > MAX_HISTORY) jobs.delete(finished.shift().id);
  };
  const pump = () => {
    if (stopped || active || !queue.length) return;
    const job = queue.shift();
    active = job;
    job.status = "RUNNING";
    job.startedAt = new Date().toISOString();
    let child;
    let timeout = null;
    let stdout = "";
    let stderr = "";
    let settled = false;
    const finish = (status, error = null, result = null) => {
      if (settled) return;
      settled = true;
      if (timeout) clearTimeout(timeout);
      job.status = status;
      job.error = error;
      job.result = result;
      job.finishedAt = new Date().toISOString();
      active = null;
      trimHistory();
      pump();
    };
    try {
      child = spawnProcess(process.execPath, [workerPath], {
        stdio: ["pipe","pipe","pipe"],
        env: { PATH: process.env.PATH || "", NODE_ENV: "production", NODE_NO_WARNINGS: "1" }
      });
    } catch (error) {
      finish("FAILED", "WORKER_SPAWN_FAILED: " + String(error.message).slice(0,300));
      return;
    }
    timeout = setTimeout(() => {
      child.kill("SIGKILL");
      finish("FAILED", "WORKER_TIMEOUT");
    }, JOB_TIMEOUT_MS);
    job.child = child;
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", chunk => {
      stdout += chunk;
      if (Buffer.byteLength(stdout) > MAX_OUTPUT_BYTES) {
        child.kill("SIGKILL");
        finish("FAILED", "WORKER_OUTPUT_LIMIT_EXCEEDED");
      }
    });
    child.stderr.on("data", chunk => { stderr = (stderr + chunk).slice(-4000); });
    child.on("error", error => finish("FAILED", "WORKER_ERROR: " + String(error.message).slice(0,300)));
    child.on("close", code => {
      if (settled) return;
      if (code !== 0) return finish("FAILED", "WORKER_EXIT_" + code + (stderr ? ": " + stderr.slice(0,500) : ""));
      try {
        const parsed = JSON.parse(stdout);
        if (!parsed || parsed.ok !== true || !parsed.result) throw new Error("Invalid worker response");
        finish("COMPLETED", null, parsed.result);
      } catch (error) {
        finish("FAILED", "WORKER_RESPONSE_INVALID: " + String(error.message).slice(0,300));
      }
    });
    child.stdin.on("error", error => finish("FAILED", "WORKER_INPUT_FAILED: " + String(error.message).slice(0,300)));
    child.stdin.end(JSON.stringify({ payload: job.payload, context: job.context }));
  };

  return {
    enqueue(payload, context = {}) {
      if (stopped) throw Object.assign(new Error("Ingestion worker is stopping."), { statusCode: 503 });
      const encoded = JSON.stringify(payload);
      if (Buffer.byteLength(encoded, "utf8") > MAX_PAYLOAD_BYTES) throw Object.assign(new Error("Feed payload exceeds the 200 KB limit."), { statusCode: 413 });
      if (queue.length >= MAX_QUEUE) throw Object.assign(new Error("Ingestion queue is full. Retry after a job completes."), { statusCode: 429 });
      const job = {
        id: crypto.randomUUID(), status: "QUEUED", createdAt: new Date().toISOString(),
        context: { sourceName: String(context.sourceName || "").slice(0,120), sourceUrl: String(context.sourceUrl || "").slice(0,2048) },
        payload, error: null, result: null
      };
      jobs.set(job.id, job);
      queue.push(job);
      pump();
      return publicJob(job);
    },
    get(id) { const job = jobs.get(id); return job ? publicJob(job) : null; },
    status() {
      return {
        worker: { mode: "ISOLATED_CHILD_PROCESS", state: stopped ? "STOPPING" : active ? "BUSY" : "READY", containerIsolation: false },
        queueDepth: queue.length,
        activeJobId: active?.id || null,
        jobs: [...jobs.values()].slice(-10).reverse().map(job => ({ id:job.id,status:job.status,createdAt:job.createdAt,finishedAt:job.finishedAt||null }))
      };
    },
    stop() {
      stopped = true;
      for (const job of queue.splice(0)) {
        job.status = "FAILED"; job.error = "PROCESS_SHUTDOWN"; job.finishedAt = new Date().toISOString();
      }
      if (active?.child) active.child.kill("SIGTERM");
    }
  };
}
