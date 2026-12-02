# JARVISER Model Provider Configuration

JARVISER accepts credentials only from server-side environment variables. Never commit API keys, place them in browser code, or include them in logs.

## Provider order

With `AI_PROVIDER=auto`, configured providers are attempted in this order:

1. Qwen
2. OpenAI
3. Gemini
4. Groq
5. Mistral
6. OpenRouter
7. Cloudflare Workers AI
8. Cerebras
9. Together AI
10. SambaNova
11. OVH anonymous fallback
12. AI Horde anonymous fallback

A provider is included only when its key and a validated HTTPS endpoint are present. A successful route is not guaranteed: upstream quotas, model availability, billing and policy may still reject a request. The router records failed attempts and moves to the next route.

## Environment variables

| Provider | Required secret | Optional endpoint | Optional model |
|---|---|---|---|
| Qwen | `QWEN_API_KEY` | `QWEN_API_URL` | `QWEN_MODEL` |
| OpenAI | `OPENAI_API_KEY` | `OPENAI_API_URL` | `OPENAI_MODEL` |
| Gemini | `GEMINI_API_KEY` | `GEMINI_API_URL` | `GEMINI_MODEL` |
| Groq | `GROQ_API_KEY` | `GROQ_API_URL` | `GROQ_MODEL` |
| Mistral | `MISTRAL_API_KEY` | `MISTRAL_API_URL` | `MISTRAL_MODEL` |
| OpenRouter | `OPENROUTER_API_KEY` | `OPENROUTER_API_URL` | `OPENROUTER_MODEL` |
| Cloudflare Workers AI | `CLOUDFLARE_AI_API_TOKEN` | `CLOUDFLARE_AI_API_URL` (required; account-scoped URL) | `CLOUDFLARE_AI_MODEL` |
| Cerebras | `CEREBRAS_API_KEY` | `CEREBRAS_API_URL` | `CEREBRAS_MODEL` |
| Together AI | `TOGETHER_API_KEY` | `TOGETHER_API_URL` | `TOGETHER_MODEL` |
| SambaNova | `SAMBANOVA_API_KEY` | `SAMBANOVA_API_URL` | `SAMBANOVA_MODEL` |

Defaults are convenience model identifiers, not promises of free access or current account entitlement. Confirm model availability, pricing, retention and rate limits with each provider before enabling it.

## Selection

- `AI_PROVIDER=auto`: all configured providers in the order above, then public fallbacks.
- `AI_PROVIDER=qwen` (or another listed provider): only that configured provider, then public fallbacks.
- Unknown provider names fail closed.

## Security and rollout

- Provider endpoints must use HTTPS and match the provider's approved host and API path.
- Cloudflare requires an account-scoped URL in the form `https://api.cloudflare.com/client/v4/accounts/<ACCOUNT_ID>/ai/v1/chat/completions`.
- API keys remain server-side and are never returned by provider status helpers.
- Do not send credentials, personal secrets, or confidential production data to third-party model providers unless the data-processing terms have been reviewed.
- Adding an environment variable does not prove that a provider works. Run a controlled test and verify the recorded provider/model and usage before promoting it.
- This change does not modify Render environment variables or trigger a deployment.
