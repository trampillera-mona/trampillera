# DIL — Classic Portal Shared News API Bridge v0.1

## Purpose
DEFENCE INDUSTRY LIVE consumes the public editorial feed maintained by TRAMPILLERA Classic Portal. The DIL page does not ingest or publish directly into the shared newsroom.

## Endpoint
- `GET https://trampillera.com/api/v1/news?limit=20`
- Read-only cross-origin request from `https://trampillera-defence-industry-live.onrender.com`.
- Classic Portal allows this exact DIL origin through its read-only CORS policy.

## Editorial and rights gates
The API itself returns only items whose source is enabled and rights-approved and whose editorial state is `VERIFIED` + `PUBLISHED`. DIL does not attempt to weaken, reinterpret, or bypass those gates. An empty response is displayed as an empty approved-news desk, not replaced with unverified RSS headlines.

## Display mapping
DIL maps the public response fields `title`, `summary`, `original_url`, `published_at`, `image_url`, `category`, `region_tags`, and `source_name` into the existing Editor-Approved News panel and dossier flow. Original publisher links remain visible.

## Preservation
The six existing Defense News RSS monitoring feeds remain separate source-monitoring panels. Their headlines are not promoted into the editor-approved block. Existing DIL calendar and audience API placeholders are not changed by this bridge.

## Operational status
This is a frontend integration only. It does not enable any source, fetch RSS into the Classic Portal database, approve rights, verify stories, publish records, or deploy the DIL Render service. The live DIL API request must be confirmed after deployment.
