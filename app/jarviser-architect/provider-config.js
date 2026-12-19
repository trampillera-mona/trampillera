import { resolveAIProviderPool } from "../ai-provider.js";

export function resolveArchitectProviderPool(profileKey, env = process.env) {
  const strict = profileKey === "atelje-gea"
    && String(env.JARVISER_ATELJE_GEMMA_STRICT || "").trim().toLowerCase() === "true";

  if (!strict) return resolveAIProviderPool(env);

  const preferredModel = typeof env.JARVISER_ATELJE_GEMMA_MODEL === "string"
    ? env.JARVISER_ATELJE_GEMMA_MODEL.trim().slice(0, 180)
    : "";
  if (!preferredModel) return [];

  return [{
    provider: "aihorde-anonymous",
    endpoint: "https://oai.aihorde.net/v1/chat/completions",
    modelsEndpoint: "https://oai.aihorde.net/v1/models",
    apiKey: "0000000000",
    model: preferredModel,
    preferredModel,
    protocol: "chat_completions",
    configured: true,
    anonymous: true,
    strictModel: true
  }];
}
