import express from "express";

const router = express.Router();
const TTS_ENDPOINT = "https://nxdev-org-tts.hf.space/v1/audio/speech";
const VOICES = new Set(["af_heart","af_bella","af_nicole","af_sarah","af_sky","am_michael","am_fenrir","am_puck","bf_emma","bf_isabella","bm_george","bm_fable"]);
const recent = new Map();
const clean = (value, limit) => typeof value === "string" ? value.trim().slice(0, limit) : "";

router.post("/tts", async (req, res) => {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const times = (recent.get(key) || []).filter(time => now - time < 60000);
  if (times.length >= 8) return res.status(429).json({ error: "Voice generation limit reached. Wait one minute before trying again." });
  const text = clean(req.body?.text, 1200);
  const voice = clean(req.body?.voice, 40);
  const speed = Number(req.body?.speed ?? 1);
  if (!text || text.length < 2) return res.status(400).json({ error: "Enter dialogue or narration text." });
  if (!VOICES.has(voice)) return res.status(400).json({ error: "Choose a supported Kokoro voice." });
  if (!Number.isFinite(speed) || speed < 0.7 || speed > 1.3) return res.status(400).json({ error: "Voice speed must be between 0.7 and 1.3." });
  times.push(now); recent.set(key, times);
  try {
    const response = await fetch(TTS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "audio/wav,audio/mpeg,application/json" },
      body: JSON.stringify({ model: "kokoro", input: text, voice, response_format: "wav", speed }),
      signal: AbortSignal.timeout(90000)
    });
    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 500);
      const message = response.status === 401 || response.status === 403
        ? "The public TTS Space requires authorization or has changed its access policy."
        : "The public TTS engine returned HTTP " + response.status + (detail ? ": " + detail : ".");
      return res.status(response.status === 429 ? 429 : 502).json({ error: message, provider: "Hugging Face · Kokoro public Space" });
    }
    const type = (response.headers.get("content-type") || "").split(";")[0].toLowerCase();
    if (!type.startsWith("audio/")) return res.status(502).json({ error: "TTS provider returned a non-audio response.", provider: "Hugging Face · Kokoro public Space" });
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.length || bytes.length > 12 * 1024 * 1024) return res.status(502).json({ error: "TTS output is empty or exceeds the 12 MB safety limit." });
    res.setHeader("Content-Type", type);
    res.setHeader("Content-Length", String(bytes.length));
    res.setHeader("Content-Disposition", 'attachment; filename="aquarelle-dialogue.wav"');
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Aquarelle-Provider", "Hugging Face Kokoro public Space");
    res.status(200).send(bytes);
  } catch (error) {
    res.status(502).json({ error: error?.name === "TimeoutError" ? "TTS provider timed out. The public CPU Space may be waking or overloaded." : "TTS request failed: " + String(error?.message || "network error").slice(0, 240), provider: "Hugging Face · Kokoro public Space" });
  }
});

export function createAquarelleSceneStudioRouter() { return router; }
