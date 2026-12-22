import { Readable } from "node:stream";

const HF_SPACE_BASE = "https://cbensimon-wan2-2-fp8da-aoti-preview2.hf.space";
const HF_FN_NAME = "generate_video";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const DEFAULT_NEGATIVE_PROMPT =
  "色调艳丽, 过曝, 静态, 细节模糊不清, 字幕, 风格, 作品, 画作, 画面, 静止, 整体发灰, " +
  "最差质量, 低质量, JPEG压缩残留, 丑陋的, 残缺的, 多余的手指, 画得不好的手部, " +
  "画得不好的脸部, 畸形的, 毁容的, 形态畸形的肢体, 手指融合, 静止不动的画面, " +
  "杂乱的背景, 三条腿, 背景人很多, 倒着走";

export function createNiftyVidRouter({ express }) {
  const router = express.Router();

  router.get("/health", (_req, res) => {
    res.json({
      ok: true,
      adapter: "MAGOLAMAQ WAN 2.2 I2V",
      provider: "public Hugging Face Space",
      inference: "not checked by health endpoint"
    });
  });

  router.post(
    "/generate",
    express.raw({ type: ["image/png", "image/jpeg", "image/webp"], limit: "8mb" }),
    async (req, res) => {
      try {
        const image = req.body;
        const mime = String(req.get("content-type") || "").split(";")[0].trim().toLowerCase();
        if (!Buffer.isBuffer(image) || !image.length) {
          return res.status(400).json({ error: "Send one PNG, JPEG or WEBP image as the request body." });
        }
        if (image.length > MAX_IMAGE_BYTES) {
          return res.status(413).json({ error: "Image must be 8 MB or smaller." });
        }
        if (!["image/png", "image/jpeg", "image/webp"].includes(mime)) {
          return res.status(415).json({ error: "Unsupported image type. Use PNG, JPEG or WEBP." });
        }

        const prompt = typeof req.query.prompt === "string" ? req.query.prompt.trim().slice(0, 2000) : "";
        if (!prompt) return res.status(400).json({ error: "A motion prompt is required." });

        const duration = clampFloat(Number(req.query.duration_seconds ?? 3.5), 0.5, 4.5);
        const steps = clampInt(Number(req.query.steps ?? 6), 1, 12);
        const requestedName = typeof req.query.filename === "string" ? req.query.filename : "source-image";
        const safeName = requestedName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100) || "source-image";
        const extension = mime === "image/jpeg" ? ".jpg" : mime === "image/webp" ? ".webp" : ".png";
        const filename = /\.[a-zA-Z0-9]{2,5}$/.test(safeName) ? safeName : safeName + extension;

        const form = new FormData();
        form.append("files", new Blob([image], { type: mime }), filename);
        const upload = await fetch(HF_SPACE_BASE + "/gradio_api/upload", {
          method: "POST",
          body: form,
          signal: AbortSignal.timeout(45000)
        });
        if (!upload.ok) {
          throw new Error("Image upload to the public Space failed (HTTP " + upload.status + "). The Space may be sleeping or rate-limited.");
        }
        const paths = await upload.json();
        if (!Array.isArray(paths) || typeof paths[0] !== "string" || !paths[0]) {
          throw new Error("The public Space returned an unexpected upload response.");
        }

        const imagePath = paths[0];
        const inputImage = {
          path: imagePath,
          url: HF_SPACE_BASE + "/gradio_api/file=" + imagePath,
          orig_name: filename,
          size: image.length,
          mime_type: mime,
          meta: { _type: "gradio.FileData" }
        };
        const data = [
          inputImage, null, prompt, steps, DEFAULT_NEGATIVE_PROMPT, duration,
          1, 1, 42, true, 6, "UniPCMultistep", 3.0, 24, false, true
        ];

        const submit = await fetch(HF_SPACE_BASE + "/gradio_api/call/" + HF_FN_NAME, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data }),
          signal: AbortSignal.timeout(30000)
        });
        if (!submit.ok) throw new Error("WAN 2.2 job submission failed (HTTP " + submit.status + ").");
        const submitted = await submit.json();
        if (!submitted || typeof submitted.event_id !== "string" || !submitted.event_id) {
          throw new Error("The public Space did not return a generation event ID.");
        }

        const upstream = await fetch(
          HF_SPACE_BASE + "/gradio_api/call/" + HF_FN_NAME + "/" + encodeURIComponent(submitted.event_id),
          { method: "GET", headers: { Accept: "text/event-stream" } }
        );
        if (!upstream.ok || !upstream.body) {
          throw new Error("Could not open the WAN 2.2 result stream (HTTP " + upstream.status + ").");
        }

        res.status(200);
        res.set({
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          "X-Accel-Buffering": "no"
        });
        const stream = Readable.fromWeb(upstream.body);
        stream.on("error", error => res.destroy(error));
        res.on("close", () => {
          if (!res.writableEnded) stream.destroy();
        });
        stream.pipe(res);
      } catch (error) {
        if (res.headersSent) return res.destroy(error);
        const message = error instanceof Error ? error.message : String(error);
        res.status(502).json({ error: message });
      }
    }
  );

  return router;
}

function clampInt(value, min, max) {
  const number = Number.isFinite(value) ? value : min;
  return Math.max(min, Math.min(max, Math.round(number)));
}
function clampFloat(value, min, max) {
  const number = Number.isFinite(value) ? value : min;
  return Math.max(min, Math.min(max, number));
}
