# Regional AI Provider Map — TRAMPILLERA

Updated: 2026-12-02

This map separates language/reasoning models from media and speech APIs. A company may appear in multiple capability domains, but each integration must use the correct product API and task contract.

## 1. JARVISER Text & Reasoning Registry

These providers belong in the text/reasoning registry, not in the Webmaster media API adapters unless they expose a distinct media API.

| Region | Provider / model family | Primary role | Routing notes |
|---|---|---|---|
| China / international | Alibaba Model Studio — Qwen | General reasoning, coding, multimodal | Preferred Qwen route; separate text and Wan/CosyVoice/Paraformer capabilities |
| China / international | Zhipu AI / Z.ai — GLM | Reasoning, coding, vision | GLM-4-Flash free claims must be checked against current account and model terms |
| China / international | Moonshot — Kimi | Long context, coding, agent tasks | Official API is pay-as-you-go; consumer membership is not API credit |
| China | DeepSeek | Reasoning, coding | Low-cost paid API; do not label permanently free |
| China / international | SiliconFlow | Hosted open-model router | Text, image, video and audio models exist; model-specific API schemas and prices |
| China | Baidu Qianfan — ERNIE | General and multimodal reasoning | Separate Qianfan text endpoints from video/image products |
| China | Tencent Cloud — Hunyuan | General/multimodal reasoning | Cloud account, region and model-specific billing |
| China | iFlytek Spark | General reasoning | Separate Spark chat from speech services |
| China | StepFun | Reasoning and multimodal | Trial/API availability must be checked in the developer account |
| China | Volcano Engine — Doubao / Seed | Reasoning and multimodal | Text models and Seedream/Seedance media jobs are separate adapters |
| Korea | Upstage — Solar | General reasoning, document AI | Signup credits are account-specific; verify quota before routing |
| Korea | Naver Cloud — HyperCLOVA X | Korean-first language tasks | Account/region eligibility; not a media adapter |
| Korea | LG AI Research — EXAONE | Open-weight reasoning | Prefer self-host/verified inference host; open weights do not equal free hosted API |
| Japan | Sakana AI | Research/open model experimentation | Model weights and demos are not a guaranteed commercial API |
| Japan | Preferred Networks | Research/open models | Treat as self-host/research until a supported hosted API is confirmed |
| India | Sarvam AI — Sarvam models | Indian-language reasoning | Official API; current pricing/credits are account and service specific |
| India | Krutrim | Indian-language reasoning | Trial/API access needs account verification |
| Middle East | TII — Falcon | Open-weight reasoning | Self-host or supported inference provider; trial credits are not assumed |
| Middle East | G42 / Inception — JAIS | Arabic/English reasoning | Open weights/hosted route must be distinguished |
| Middle East | Mistral / MGX | Reasoning and regional deployments | Mistral API is separate from regional cloud/partner hosting |
| Russia | Sber — GigaChat | Russian-language reasoning | Regional registration and terms; not a global fallback assumption |
| Russia | Yandex Cloud — YandexGPT | Russian-language reasoning | Cloud API and small free quota are account-dependent |
| Global / Israel | AI21 — Jamba | Reasoning | API pricing and current model availability need live verification |
| Global / Germany | Aleph Alpha | Enterprise language/document AI | Treat as enterprise/API access, not presumed free |
| Vietnam | FPT AI | Vietnamese language and speech | Text, TTS and STT are separate services |
| Thailand | SCB 10X — OpenThaiGPT | Thai language reasoning | Open weights/hosted API must be distinguished |
| Singapore / SEA | AI Singapore — SEA-LION | Southeast Asian languages | Open weights and hosted inference are separate routes |
| Global | Mistral AI | Reasoning and coding | Paid API with limited trial/low-tier access where offered |
| Global | OpenRouter | Model routing / aggregator | Provider/model availability and free quotas change; use :free only when eligible |
| Global | Groq | Fast inference | Provider/model-specific rate limits; do not treat every model as free |
| Global | Cerebras | Fast inference | Promotional credits are not a permanent free tier |
| Global | Cloudflare Workers AI | Hosted inference | Daily free allocation depends on account/product policy |
| Global | OpenAI | General reasoning | Paid API unless the account has explicit credit |

### Routing classes

- TEXT_REASONING: conversation, coding, planning, classification.
- VISION_UNDERSTANDING: image/video input understanding; not image generation.
- EMBEDDING_RERANKING: retrieval/indexing; not chat completion.
- OCR_DOCUMENT: document parsing and OCR; not speech transcription.
- LOCAL_OPEN_WEIGHT: open weights on a controlled local or private inference runtime.
- HOSTED_AGGREGATOR: routed through a platform such as SiliconFlow or OpenRouter; preserve the underlying model and host in audit records.

## 2. Webmaster media and speech registry

The separate UI at /control/webmaster/ contains 59 catalog entries across Image, Video, Music, TTS and STT. Regional tags identify provider origin or intended platform region, not guaranteed endpoint availability.

### Capability placement

| Provider | Image | Video | Music | TTS | STT |
|---|:---:|:---:|:---:|:---:|:---:|
| Zhipu / CogView / CogVideoX | ✓ | ✓* | — | — | — |
| MiniMax | ✓ | ✓ | ✓ | ✓ | — |
| SiliconFlow | ✓ | ✓ | △ | △ | △ |
| Alibaba Model Studio | ✓ | ✓ Wan | — | ✓ CosyVoice | ✓ Paraformer |
| Baidu Qianfan / Speech | ✓* | ✓ | — | ✓ | ✓ |
| Tencent Cloud | ✓ Hunyuan | ✓ HunyuanVideo | — | ✓ | ✓ |
| iFlytek | — | — | — | ✓ | ✓ |
| StepFun | — | ✓* | — | — | — |
| Volcano Engine / ByteDance | ✓ Seedream | ✓ Seedance | — | — | — |
| Sarvam AI | — | — | — | ✓ Bulbul | ✓ Saaras |
| FPT AI | — | — | — | ✓ | ✓ |
| Google | ✓ Imagen | ✓ Veo | — | ✓ | ✓ audio understanding |
| ElevenLabs | — | — | △* | ✓ | ✓ |
| Groq | — | — | — | — | ✓ hosted transcription |
| Open model hosts | ✓ | ✓ | ✓ | ✓ | ✓ |

Legend: ✓ capability listed in the product family or official documentation; △ requires model-specific verification; * do not assume the named model is currently exposed as a supported public API. The catalogue's REVIEW REQUIRED state is intentional.

### API task contracts

- Image: generate, edit, variation, upscale; normalize image assets and metadata.
- Video: submit, poll, optional webhook, cancel; store task ID and fetch completed media asynchronously.
- Music: submit, poll, retrieve; preserve duration, stems/segments and license metadata.
- TTS: synthesize, optional stream; preserve voice ID, language, format and timing metadata.
- STT: transcribe, optional stream/batch; preserve timestamps, language, diarization and confidence.

Never implement these as generic chat-completion requests. Providers with several capabilities should expose separate adapters or capability modules even when they share credentials.

## 3. Access and free-tier classification

The user's supplied free-credit claims are leads for verification, not production entitlements. The catalogue must use these distinct labels:

- OPEN_WEIGHTS: downloadable weights; compute and hosting still have a cost.
- FREE_API_QUOTA: official API with an explicitly documented recurring free quota.
- SIGNUP_CREDITS: one-time or promotional account credit.
- CONSUMER_FREE_CREDITS: web-app allowance; not API access.
- PAY_AS_YOU_GO: official API billed by usage.
- PARTNER_OR_ENTERPRISE: access subject to approval or contract.
- UNVERIFIED: insufficient current official evidence.

Examples verified from official documentation at this update:
- Moonshot's API overview describes pay-as-you-go billing; Kimi membership is a separate product.
- SiliconFlow's pricing page advertises $1 in starting credits and lists paid image/video model prices. Its credit is not a permanent free quota.
- Alibaba's Wan video guide describes asynchronous task submission and polling.
- Sarvam documents ₹100 signup credits for verified users and separately publishes per-API pricing for STT/TTS.
- Baidu Qianfan video endpoints return task IDs and require asynchronous result retrieval.

The values above are point-in-time evidence, not a promise that a new account will receive credits. Before enabling any provider, verify current official terms, regional eligibility, billing, data retention, training use and commercial output rights.

## 4. Current status and next steps

- The UI catalog is a discovery and planning surface; it does not authenticate or call providers.
- No provider should be marked VERIFIED until a server-side capability-specific request succeeds and the output is validated and audited.
- Do not configure secrets in the browser or commit them to Git.
- Add budgets and per-provider cost caps before enabling paid routes.
- The next technical step is a normalized server-side registry with separate adapters and asynchronous job storage. Do not connect every provider at once; begin with a small set selected by useful free quota, region access, quality and policy.
