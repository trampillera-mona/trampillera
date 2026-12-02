const QWEN_WORKSPACE_HOST = /^[a-z0-9-]+\.(?:ap-southeast-1|eu-central-1|us-east-1|cn-beijing|cn-hongkong|ap-northeast-1)\.maas\.aliyuncs\.com$/i;
const QWEN_LEGACY_HOSTS = new Set([
  "dashscope-intl.aliyuncs.com",
  "dashscope.aliyuncs.com",
  "cn-hongkong.dashscope.aliyuncs.com"
]);

const OPENAI_COMPATIBLE_PROVIDERS = {
  gemini: {
    keyEnv:"GEMINI_API_KEY", urlEnv:"GEMINI_API_URL",
    endpoint:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    host:"generativelanguage.googleapis.com", modelEnv:"GEMINI_MODEL", model:"gemini-2.5-flash"
  },
  groq: {
    keyEnv:"GROQ_API_KEY", urlEnv:"GROQ_API_URL",
    endpoint:"https://api.groq.com/openai/v1/chat/completions",
    host:"api.groq.com", modelEnv:"GROQ_MODEL", model:"llama-3.3-70b-versatile"
  },
  mistral: {
    keyEnv:"MISTRAL_API_KEY", urlEnv:"MISTRAL_API_URL",
    endpoint:"https://api.mistral.ai/v1/chat/completions",
    host:"api.mistral.ai", modelEnv:"MISTRAL_MODEL", model:"mistral-small-latest"
  },
  openrouter: {
    keyEnv:"OPENROUTER_API_KEY", urlEnv:"OPENROUTER_API_URL",
    endpoint:"https://openrouter.ai/api/v1/chat/completions",
    host:"openrouter.ai", modelEnv:"OPENROUTER_MODEL", model:"qwen/qwen3-30b-a3b:free"
  },
  cloudflare: {
    keyEnv:"CLOUDFLARE_AI_API_TOKEN", urlEnv:"CLOUDFLARE_AI_API_URL",
    endpoint:"", host:"api.cloudflare.com", modelEnv:"CLOUDFLARE_AI_MODEL", model:"@cf/meta/llama-3.3-70b-instruct-fp8-fast"
  },
  cerebras: {
    keyEnv:"CEREBRAS_API_KEY", urlEnv:"CEREBRAS_API_URL",
    endpoint:"https://api.cerebras.ai/v1/chat/completions",
    host:"api.cerebras.ai", modelEnv:"CEREBRAS_MODEL", model:"llama3.1-8b"
  },
  together: {
    keyEnv:"TOGETHER_API_KEY", urlEnv:"TOGETHER_API_URL",
    endpoint:"https://api.together.xyz/v1/chat/completions",
    host:"api.together.xyz", modelEnv:"TOGETHER_MODEL", model:"meta-llama/Llama-3.3-70B-Instruct-Turbo"
  },
  sambanova: {
    keyEnv:"SAMBANOVA_API_KEY", urlEnv:"SAMBANOVA_API_URL",
    endpoint:"https://api.sambanova.ai/v1/chat/completions",
    host:"api.sambanova.ai", modelEnv:"SAMBANOVA_MODEL", model:"Meta-Llama-3.3-70B-Instruct"
  }
};
const PROVIDER_ORDER = ["qwen","openai","gemini","groq","mistral","openrouter","cloudflare","cerebras","together","sambanova"];

const textValue = (value, max = 120) => typeof value === "string" ? value.trim().slice(0,max) : "";

function validSecureEndpoint(endpoint, allowedHost, allowedPath) {
  let parsed;
  try { parsed = new URL(endpoint); } catch { return null; }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash || parsed.port) return null;
  if (parsed.hostname.toLowerCase() !== allowedHost || parsed.pathname !== allowedPath) return null;
  return parsed;
}

export function resolveAIProviderConfig(env = process.env) {
  const provider = textValue(env.AI_PROVIDER || "qwen",32).toLowerCase() || "qwen";
  let apiKey = "";
  let endpoint = "";
  let model = "";
  let protocol = "chat_completions";

  if (provider === "qwen") {
    apiKey = textValue(env.QWEN_API_KEY,4096);
    endpoint = textValue(env.QWEN_API_URL,1000);
    model = textValue(env.QWEN_MODEL || "qwen4-max");
  } else if (provider === "openai") {
    apiKey = textValue(env.OPENAI_API_KEY,4096);
    endpoint = textValue(env.OPENAI_API_URL || "https://api.openai.com/v1/responses",1000);
    model = textValue(env.OPENAI_MODEL || "gpt-4.1-mini");
  } else if (OPENAI_COMPATIBLE_PROVIDERS[provider]) {
    const spec = OPENAI_COMPATIBLE_PROVIDERS[provider];
    apiKey = textValue(env[spec.keyEnv],4096);
    endpoint = textValue(env[spec.urlEnv] || spec.endpoint,1000);
    model = textValue(env[spec.modelEnv] || spec.model);
  } else {
    return { provider, model:"", configured:false, reason:"unsupported_provider" };
  }

  if (!apiKey || !endpoint) return { provider, model, configured:false, reason:"missing_credentials_or_endpoint" };

  let parsed;
  try { parsed = new URL(endpoint); } catch {
    return { provider, model, configured:false, reason:"invalid_endpoint" };
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash || parsed.port) {
    return { provider, model, configured:false, reason:"invalid_endpoint" };
  }

  if (provider === "qwen") {
    const workspaceHost = QWEN_WORKSPACE_HOST.test(parsed.hostname);
    const legacyHost = QWEN_LEGACY_HOSTS.has(parsed.hostname.toLowerCase());
    if ((!workspaceHost && !legacyHost) || parsed.pathname !== "/compatible-mode/v1/chat/completions") {
      return { provider, model, configured:false, reason:"invalid_endpoint" };
    }
  } else if (provider === "openai") {
    if (parsed.hostname !== "api.openai.com" || !["/v1/responses","/v1/chat/completions"].includes(parsed.pathname)) {
      return { provider, model, configured:false, reason:"invalid_endpoint" };
    }
    protocol = parsed.pathname === "/v1/responses" ? "responses" : "chat_completions";
  } else {
    const spec = OPENAI_COMPATIBLE_PROVIDERS[provider];
    const expectedPath = provider === "cloudflare"
      ? /^\/client\/v4\/accounts\/[a-zA-Z0-9_-]+\/ai\/v1\/chat\/completions$/
      : new RegExp("^" + new URL(spec.endpoint).pathname.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$");
    if (parsed.hostname.toLowerCase() !== spec.host || !expectedPath.test(parsed.pathname)) {
      return { provider, model, configured:false, reason:"invalid_endpoint" };
    }
  }

  return { provider, apiKey, endpoint:parsed.toString(), model, protocol, configured:true };
}

/**
 * Ordered provider pool. Only providers with configured credentials and a
 * validated HTTPS endpoint are eligible. Anonymous fallbacks remain last.
 */
export function resolveAIProviderPool(env = process.env) {
  const requested = textValue(env.AI_PROVIDER || "auto",32).toLowerCase() || "auto";
  const providers = [];
  const addConfigured = name => {
    const config = resolveAIProviderConfig({ ...env, AI_PROVIDER:name });
    if (config.configured) providers.push(config);
  };

  if (requested === "auto") {
    for (const name of PROVIDER_ORDER) addConfigured(name);
  } else if (PROVIDER_ORDER.includes(requested)) {
    addConfigured(requested);
  } else return [];

  providers.push({
    provider:"ovh-anonymous",
    endpoint:"https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions",
    model:textValue(env.OVH_AI_MODEL || "qwen@latest?input_cost<0.5",120),
    protocol:"chat_completions", configured:true, anonymous:true
  });
  providers.push({
    provider:"aihorde-anonymous",
    endpoint:"https://oai.aihorde.net/v1/chat/completions",
    modelsEndpoint:"https://oai.aihorde.net/v1/models",
    apiKey:"0000000000", model:"online-worker-pool",
    protocol:"chat_completions", configured:true, anonymous:true
  });
  return providers;
}

export function getAIProviderPoolStatus(env = process.env) {
  const preferred = textValue(env.AI_PROVIDER || "qwen",32).toLowerCase() || "qwen";
  const providers = resolveAIProviderPool(env);
  return providers.length
    ? `${preferred} · model pool → ${providers.map(item => item.provider).join(" → ")}`
    : `${preferred} · model pool · no configured routes`;
}

export function getAIProviderStatus(config = resolveAIProviderConfig()) {
  return config.configured
    ? `${config.provider} · configured · ${config.model}`
    : `${config.provider} · not configured`;
}

export function buildAIRequestBody(config, message) {
  if (config.protocol === "responses") return { model:config.model, input:message };
  if (config.provider === "aihorde-anonymous") return { models:config.models || [], messages:[{role:"user",content:message}], stream:false };
  return { model:config.model, messages:[{role:"user",content:message}], stream:false };
}

export function extractAIReply(data, protocol) {
  if (!data || typeof data !== "object") return "";
  if (protocol === "responses") {
    if (typeof data.output_text === "string") return data.output_text.trim();
    return (data.output || []).flatMap(item => item.content || [])
      .filter(item => item.type === "output_text").map(item => item.text || "").join("\n").trim();
  }
  const content = data.choices?.[0]?.message?.content;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) return content.map(part => typeof part === "string" ? part : (part.text || "")).join("\n").trim();
  return "";
}

export function extractAIUsage(data) {
  const safeCount = value => {
    const count = Number(value ?? 0);
    return Number.isFinite(count) && count >= 0 ? Math.floor(count) : 0;
  };
  return {
    inputTokens:safeCount(data?.usage?.input_tokens ?? data?.usage?.prompt_tokens),
    outputTokens:safeCount(data?.usage?.output_tokens ?? data?.usage?.completion_tokens)
  };
}
