import crypto from "node:crypto";

const MODEL = "wan-video/wan-2.2-5b-fast";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function apiError(data, fallback) {
  return data?.detail || data?.error || data?.title || fallback;
}

async function replicateRequest(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(apiError(data, `Replicate API HTTP ${response.status}`));
    error.status = response.status;
    throw error;
  }
  return data;
}

function outputUrl(output) {
  if (typeof output === "string") return output;
  if (Array.isArray(output)) {
    for (const item of output) {
      const found = outputUrl(item);
      if (found) return found;
    }
  }
  if (output && typeof output === "object") {
    for (const key of ["url", "href"]) {
      if (typeof output[key] === "string") return output[key];
    }
  }
  return "";
}

export function createReplicateWan22Router(express) {
  const router = express.Router();

  router.post("/predictions", express.raw({ type: ["image/jpeg", "image/png", "image/webp"], limit: MAX_IMAGE_BYTES }), async (req, res) => {
    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) return res.status(503).json({ error: "REPLICATE_NOT_CONFIGURED · Add REPLICATE_API_TOKEN in Render Environment." });
    const image = req.body;
    const mime = req.get("content-type")?.split(";")[0]?.trim().toLowerCase();
    let prompt = "";\n    try { prompt = Buffer.from(String(req.get("x-motion-prompt") || ""), "base64").toString("utf8").trim().slice(0, 1800); }\n    catch { return res.status(400).json({ error: "Invalid motion prompt encoding." }); }
    const frames = Number(req.get("x-num-frames") || 81);
    const resolution = req.get("x-resolution") === "720p" ? "720p" : "480p";
    const aspect = ["16:9", "9:16"].includes(req.get("x-aspect-ratio")) ? req.get("x-aspect-ratio") : "16:9";

    if (!Buffer.isBuffer(image) || !image.length) return res.status(400).json({ error: "Select an image before generating." });
    if (!IMAGE_TYPES.has(mime)) return res.status(415).json({ error: "Only JPEG, PNG and WebP images are supported." });
    if (image.length > MAX_IMAGE_BYTES) return res.status(413).json({ error: "Image exceeds the 8 MB limit." });
    if (prompt.length < 12) return res.status(400).json({ error: "Motion prompt must contain at least 12 characters." });
    if (![81, 101, 121].includes(frames)) return res.status(400).json({ error: "Invalid frame count." });

    try {
      const form = new FormData();
      const ext = mime === "image/jpeg" ? "jpg" : mime === "image/png" ? "png" : "webp";
      form.append("content", new Blob([image], { type: mime }), `trampillera-source-${crypto.randomUUID()}.${ext}`);
      const uploaded = await replicateRequest("https://api.replicate.com/v1/files", token, { method: "POST", body: form });
      if (!uploaded?.urls?.get || !uploaded?.id) throw new Error("Replicate file upload did not return a valid file record.");

      const prediction = await replicateRequest(`https://api.replicate.com/v1/models/${MODEL}/predictions`, token, {
        method: "POST",
        headers: { "Content-Type": "application/json", Prefer: "wait=1", "Cancel-After": "10m" },
        body: JSON.stringify({
          input: {
            prompt,
            image: uploaded.urls.get,
            go_fast: true,
            num_frames: frames,
            resolution,
            aspect_ratio: aspect,
            frames_per_second: 16,
            sample_shift: 5,
            negative_prompt: "blurry, distorted face, extra limbs, duplicate subject, flicker, text, watermark",
            optimize_prompt: false
          }
        })
      });
      if (!prediction?.id) throw new Error("Replicate did not return a prediction ID.");
      res.json({ id: prediction.id, status: prediction.status, model: MODEL });
    } catch (error) {
      console.error("[REPLICATE_WAN22_CREATE]", JSON.stringify({ status: error.status || 0, message: String(error.message || error).slice(0, 300) }));
      res.status(error.status && error.status < 500 ? error.status : 502).json({ error: `REPLICATE_REQUEST_FAILED · ${error.message || "Unable to start prediction."}` });
    }
  });

  router.get("/predictions/:id", async (req, res) => {
    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) return res.status(503).json({ error: "REPLICATE_NOT_CONFIGURED." });
    if (!/^[a-z0-9]{20,40}$/i.test(req.params.id)) return res.status(400).json({ error: "Invalid prediction ID." });
    try {
      const prediction = await replicateRequest(`https://api.replicate.com/v1/predictions/${req.params.id}`, token);
      res.json({
        id: prediction.id,
        status: prediction.status,
        error: prediction.error || null,
        outputAvailable: Boolean(outputUrl(prediction.output)),
        model: MODEL
      });
    } catch (error) {
      res.status(error.status && error.status < 500 ? error.status : 502).json({ error: error.message || "Unable to check prediction." });
    }
  });

  router.get("/predictions/:id/video", async (req, res) => {
    const token = process.env.REPLICATE_API_TOKEN;
    if (!token) return res.status(503).json({ error: "REPLICATE_NOT_CONFIGURED." });
    if (!/^[a-z0-9]{20,40}$/i.test(req.params.id)) return res.status(400).json({ error: "Invalid prediction ID." });
    try {
      const prediction = await replicateRequest(`https://api.replicate.com/v1/predictions/${req.params.id}`, token);
      if (prediction.status !== "succeeded") return res.status(409).json({ error: "VIDEO_NOT_READY · Prediction status: " + prediction.status });
      const url = outputUrl(prediction.output);
      if (!url || !url.startsWith("https://")) return res.status(502).json({ error: "No valid video URL was returned by the model." });
      const upstream = await fetch(url);
      if (!upstream.ok || !upstream.body) return res.status(502).json({ error: "Generated video could not be retrieved." });
      const type = upstream.headers.get("content-type") || "";
      if (!type.startsWith("video/")) return res.status(502).json({ error: "Replicate output is not a video file." });
      res.setHeader("Content-Type", type);
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("Content-Disposition", req.query.download === "1" ? 'attachment; filename="TRAMPILLERA-MEDIA-WAN22-REPLICATE.mp4"' : "inline");
      if (upstream.headers.get("content-length")) res.setHeader("Content-Length", upstream.headers.get("content-length"));
      const { Readable } = await import("node:stream");
      Readable.fromWeb(upstream.body).pipe(res);
    } catch (error) {
      res.status(error.status && error.status < 500 ? error.status : 502).json({ error: error.message || "Video retrieval failed." });
    }
  });

  return router;
}
