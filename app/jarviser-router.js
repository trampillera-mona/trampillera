import {
  buildAIRequestBody,
  extractAIReply,
  extractAIUsage
} from "./ai-provider.js";

const timeoutSignal = ms => AbortSignal.timeout(ms);

async function discoverHordeModels(config, fetchImpl) {
  const response = await fetchImpl(config.modelsEndpoint, {
    headers: { Authorization: `Bearer ${config.apiKey}` },
    signal: timeoutSignal(8000)
  });
  if (!response.ok) throw new Error(`model_catalog_http_${response.status}`);
  const payload = await response.json();
  const models = Array.isArray(payload?.data) ? payload.data : [];
  const online = models.filter(item => typeof item?.id === "string" && item.id && Number(item?.x_horde?.workers ?? 0) > 0);
  if (config.preferredModel) {
    const preferred = online.find(item => item.id === config.preferredModel);
    if (!preferred) throw new Error("preferred_model_unavailable");
    return [preferred.id];
  }
  return online.slice(0, 5).map(item => item.id);
}

export async function requestAIWithFallback({
  providers,
  message,
  messages,
  systemPrompt,
  fetchImpl = fetch
}) {
  const attempts = [];

  for (const original of providers) {
    const config = { ...original };
    try {
      if (config.provider === "aihorde-anonymous") {
        config.models = await discoverHordeModels(config, fetchImpl);
        if (!config.models.length) throw new Error("no_online_models");
      }

      const body = buildAIRequestBody(config, message);
      if (config.protocol === "chat_completions") {
        const conversation = Array.isArray(messages) && messages.length
          ? messages.slice(-12).map(item => ({ role: item.role === "assistant" ? "assistant" : "user", content: String(item.content || "").slice(0, 1600) }))
          : body.messages;
        body.messages = [{ role: "system", content: systemPrompt }, ...conversation];
        body.max_tokens = 1800;
        body.temperature = 0.4;
      } else if (config.protocol === "responses") {
        body.instructions = systemPrompt;
      }

      const headers = { "Content-Type": "application/json" };
      if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;

      const response = await fetchImpl(config.endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: timeoutSignal(config.provider === "aihorde-anonymous" ? 45000 : 25000)
      });
      if (!response.ok) {
        attempts.push({ provider: config.provider, status: response.status });
        continue;
      }

      const data = await response.json().catch(() => ({}));
      const reply = extractAIReply(data, config.protocol);
      if (!reply) {
        attempts.push({ provider: config.provider, error: "empty_response" });
        continue;
      }
      const returnedModel = typeof data?.model === "string" ? data.model : (config.models?.[0] || config.model);
      if (config.preferredModel && returnedModel !== config.preferredModel) {
        attempts.push({ provider: config.provider, error: "preferred_model_mismatch", model: returnedModel });
        continue;
      }

      return {
        ok: true,
        reply,
        provider: config.provider,
        model: returnedModel,
        usage: extractAIUsage(data),
        attempts
      };
    } catch (error) {
      const reason = error?.name === "TimeoutError" || error?.name === "AbortError"
        ? "timeout"
        : String(error?.message || "provider_error").slice(0, 80);
      attempts.push({ provider: config.provider, error: reason });
    }
  }

  return { ok: false, attempts };
}
