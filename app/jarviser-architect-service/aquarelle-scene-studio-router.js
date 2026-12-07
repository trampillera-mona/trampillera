import express from "express";

/* Retired external TTS route. No provider network request is made. */
const router = express.Router();
router.post("/tts", (_req, res) => {
  res.setHeader("Cache-Control", "no-store");
  return res.status(410).json({
    error: "External voice generation is disabled. JARVISER must first verify a non-Hugging-Face audio provider.",
    provider: null,
    providerConfigured: false
  });
});
export function createAquarelleSceneStudioRouter() { return router; }
