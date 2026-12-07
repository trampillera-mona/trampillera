import express from "express";
import { fileURLToPath } from "node:url";
import { createArchitectAssistantRouter } from "../jarviser-architect/router.js";
import { createToceRouter } from "../toce-broker/express-router.js";
import { createAquarelleGenerationRouter } from "./aquarelle-generation-router.js";
import { createAquarelleSceneStudioRouter } from "./aquarelle-scene-studio-router.js";
import { createAquarelleCloudflareImageRouter } from "./aquarelle-cloudflare-image-router.js";

const app = express();
const port = Number(process.env.PORT || 10000);
const allowedOrigins = new Set([
  "https://atelje-gea-showcase.onrender.com",
  "https://atelje-gea-jarviser.onrender.com",
  "https://realty.trampillera.com",
  "https://trampillera.onrender.com",
  "https://trampillera.com"
]);

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use((req, res, next) => {
  const origin = req.get("origin");
  if (origin && !allowedOrigins.has(origin)) {
    return res.status(403).json({ error: "Origin is not allowed." });
  }
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.setHeader("Access-Control-Max-Age", "600");
  }
  if (req.method === "OPTIONS") return res.status(204).end();
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});
app.use(express.json({ limit: "32kb" }));
app.use("/aquarelle", express.static(fileURLToPath(new URL("../public/aquarelle", import.meta.url)), {
  index: "index.html",
  setHeaders(res, filePath) {
    if (filePath.endsWith(".html")) res.setHeader("Cache-Control", "no-store");
  }
}));
app.use("/toce", createToceRouter());
app.use("/api/aquarelle/generation", createAquarelleGenerationRouter());
app.use("/api/aquarelle/cloudflare-image", createAquarelleCloudflareImageRouter());
app.use("/api/aquarelle/scene-studio", createAquarelleSceneStudioRouter());
app.get("/ready", (_req, res) => res.json({
  ok: true,
  service: "atelje-gea-jarviser",
  profile: "ATELJE_GEA",
  profiles: ["ATELJE_GEA","LUXIMMO_REALTOR"],
  modules: ["AQUARELLE_LOUIS", "TRAMPILLERA_OPEN_COMPUTE_EXCHANGE", "TRAMPILLERA_OPEN_TECHNOLOGY_LAB"],
  toce_mode: "OBSERVE_AND_DRY_RUN",
  toce_dispatch_enabled: false,
  persistence: "disabled"
}));
app.use("/api/jarviser-architect", createArchitectAssistantRouter("atelje-gea"));
app.use("/api/jarviser-realtor", createArchitectAssistantRouter("luximmo-realtor"));
app.use((err, _req, res, _next) => {
  res.status(500).json({ error: "The assistant service encountered an unexpected error." });
});
app.listen(port, "0.0.0.0", () => {
  console.log(JSON.stringify({ event: "service_started", service: "atelje-gea-jarviser", port }));
});
