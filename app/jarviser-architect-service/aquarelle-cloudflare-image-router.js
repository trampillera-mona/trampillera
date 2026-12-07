import express from "express";
import crypto from "node:crypto";

const MODEL = "@cf/black-forest-labs/flux-1-schnell";
const MAX_PROMPT = 2048;
const MAX_IMAGE_BASE64 = 18 * 1024 * 1024;
const clean = (value, limit = 500) => typeof value === "string" ? value.trim().slice(0, limit) : "";
const safeEqual = (left, right) => {
  const a = Buffer.from(String(left || ""));
  const b = Buffer.from(String(right || ""));
  return a.length > 0 && a.length === b.length && crypto.timingSafeEqual(a, b);
};
const configured = env => Boolean(
  /^[a-f0-9]{32}$/i.test(env.CLOUDFLARE_ACCOUNT_ID || "") &&
  clean(env.CLOUDFLARE_WORKERS_AI_API_TOKEN, 4096) &&
  clean(env.AQUARELLE_GENERATION_ACCESS_TOKEN, 4096)
);

export function cloudflareImageStatus(env = process.env) {
  const ready = configured(env);
  return {
    provider: "Cloudflare Workers AI",
    model: MODEL,
    modality: "text-to-image",
    configured: ready,
    available: ready,
    execution: "SERVER_SIDE_ONLY",
    dispatchRequiresPerJobApproval: true,
    spendAuthorized: false,
    note: ready
      ? "Credentials are present. Account entitlement, remaining quota, model access and a successful request still require a live verification."
      : "Set CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_WORKERS_AI_API_TOKEN and AQUARELLE_GENERATION_ACCESS_TOKEN in Render."
  };
}

export function createAquarelleCloudflareImageRouter({
  env = process.env,
  fetchImpl = globalThis.fetch,
  now = () => Date.now()
} = {}) {
  const router = express.Router();
  const requests = new Map();

  function authorize(req, res, next) {
    const expected = env.AQUARELLE_GENERATION_ACCESS_TOKEN || "";
    const supplied = String(req.get("authorization") || "").replace(/^Bearer\\s+/i, "");
    if (!expected || !safeEqual(supplied, expected)) {
      return res.status(401).json({ error: "AQUARELLE studio access is not authorized." });
    }
    next();
  }

  function rateLimit(req, res, next) {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const recent = (requests.get(key) || []).filter(timestamp => now() - timestamp < 900000);
    if (recent.length >= 3) return res.status(429).json({ error: "Cloud image request limit reached. Try again later." });
    recent.push(now());
    requests.set(key, recent);
    next();
  }

  router.get("/status", (_req, res) => res.setHeader("Cache-Control", "no-store").json(cloudflareImageStatus(env)));

  router.post("/generate", authorize, rateLimit, async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const prompt = clean(req.body?.prompt, MAX_PROMPT);
    if (prompt.length < 8) return res.status(400).json({ error: "Enter an image prompt of at least 8 characters." });
    if (req.body?.approveExternalProcessing !== true) {
      return res.status(400).json({ error: "Explicit approval for external image processing is required." });
    }
    if (!configured(env)) return res.status(503).json({ error: "Cloudflare Workers AI is not configured on Render.", availability: cloudflareImageStatus(env) });

    const accountId = env.CLOUDFLARE_ACCOUNT_ID;
    const endpoint = "https://api.cloudflare.com/client/v4/accounts/" + accountId + "/ai/run/" + MODEL;
    try {
      const response = await fetchImpl(endpoint, {
        method: "POST",
        signal: AbortSignal.timeout(60000),
        headers: {
          Authorization: "Bearer " + env.CLOUDFLARE_WORKERS_AI_API_TOKEN,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ prompt, steps: 4 })
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || payload.success !== true) {
        const providerMessage = Array.isArray(payload.errors)
          ? payload.errors.map(item => clean(item?.message, 180)).filter(Boolean).join("; ")
          : "";
        return res.status(response.status === 429 ? 429 : 502).json({
          error: "Cloudflare Workers AI request was not successful.",
          providerStatus: response.status,
          detail: providerMessage || "Provider returned an unsuccessful response."
        });
      }
      const image = payload.result?.image;
      if (typeof image !== "string" || image.length === 0 || image.length > MAX_IMAGE_BASE64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) {
        return res.status(502).json({ error: "Cloudflare response did not contain a supported base64 image." });
      }
      return res.status(200).json({
        provider: "Cloudflare Workers AI",
        model: MODEL,
        status: "COMPLETED",
        contentType: "image/jpeg",
        imageBase64: image,
        provenance: {
          providerResponseVerified: true,
          outputDecodedByStudio: false,
          persisted: false,
          spendAuthorizedByStudio: false
        }
      });
    } catch (error) {
      const timeout = error?.name === "TimeoutError" || error?.name === "AbortError";
      return res.status(502).json({ error: timeout ? "Cloudflare Workers AI request timed out." : "Cloudflare Workers AI could not be reached." });
    }
  });

  return router;
}
