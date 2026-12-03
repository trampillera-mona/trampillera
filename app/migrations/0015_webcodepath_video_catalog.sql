-- WEBCodePath video catalogue backed by the JARVISER source and media registries.
-- Metadata-only YouTube oEmbed integration; videos remain embedded at their original source.

CREATE TABLE IF NOT EXISTS webcodepath_video_catalog (
  video_id TEXT PRIMARY KEY CHECK (video_id ~ '^[A-Za-z0-9_-]{11}$'),
  source_id BIGINT NOT NULL REFERENCES jarviser_sources(id) ON DELETE RESTRICT,
  media_asset_id UUID NOT NULL REFERENCES jarviser_media_assets(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN ('programming','web','webcoder','ai','data','devops','product')),
  level TEXT NOT NULL DEFAULT 'Beginner' CHECK (level IN ('Beginner','Intermediate','Advanced','All levels')),
  language_code TEXT NOT NULL DEFAULT 'en',
  duration_label TEXT NOT NULL DEFAULT 'Video lesson',
  creator_name TEXT NOT NULL DEFAULT '',
  video_url TEXT NOT NULL UNIQUE,
  thumbnail_url TEXT NOT NULL DEFAULT '',
  published_at DATE,
  metadata_status TEXT NOT NULL DEFAULT 'CURATED' CHECK (metadata_status IN ('CURATED','SYNCED','UNAVAILABLE')),
  last_metadata_check TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(metadata)='object'),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS webcodepath_video_catalog_category_idx
  ON webcodepath_video_catalog(category, level, created_at DESC);
CREATE INDEX IF NOT EXISTS webcodepath_video_catalog_source_idx
  ON webcodepath_video_catalog(source_id, active);

CREATE TABLE IF NOT EXISTS webcodepath_video_sync_events (
  id BIGSERIAL PRIMARY KEY,
  video_id TEXT NOT NULL REFERENCES webcodepath_video_catalog(video_id) ON DELETE RESTRICT,
  source_id BIGINT NOT NULL REFERENCES jarviser_sources(id) ON DELETE RESTRICT,
  connector_id BIGINT NOT NULL REFERENCES jarviser_source_connectors(id) ON DELETE RESTRICT,
  event_status TEXT NOT NULL CHECK (event_status IN ('SYNCED','UNAVAILABLE')),
  details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details)='object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS webcodepath_video_sync_events_video_idx
  ON webcodepath_video_sync_events(video_id, created_at DESC);

INSERT INTO jarviser_sources
  (source_key,publisher_name,publisher_domain,canonical_url,source_type,access_basis,
   rights_status,trust_tier,trust_rationale,allowed_uses,language_code,refresh_after_hours,
   visibility_scope,source_status,terms_url,rights_notes,created_by)
VALUES
  ('freecodecamp-youtube','freeCodeCamp.org','youtube.com','https://www.youtube.com/@freecodecamp',
   'VIDEO_METADATA','OFFICIAL_API','APPROVED','UNASSESSED','',
   '["read"]'::jsonb,'en',24,'PUBLIC','ACTIVE',
   'https://developers.google.com/youtube/terms/api-services-terms-of-service',
   'Metadata-only access through the official YouTube oEmbed endpoint. Original videos are played through YouTube privacy-enhanced embeds. No downloading, transcript extraction, rehosting, model training or redistribution.',
   'system:webcodepath'),
  ('harvard-cs50-youtube','Harvard CS50','youtube.com','https://www.youtube.com/@cs50',
   'VIDEO_METADATA','OFFICIAL_API','APPROVED','UNASSESSED','',
   '["read"]'::jsonb,'en',24,'PUBLIC','ACTIVE',
   'https://developers.google.com/youtube/terms/api-services-terms-of-service',
   'Metadata-only access through the official YouTube oEmbed endpoint. Original videos are played through YouTube privacy-enhanced embeds. No downloading, transcript extraction, rehosting, model training or redistribution.',
   'system:webcodepath')
ON CONFLICT (source_key) DO NOTHING;

INSERT INTO jarviser_source_connectors
  (source_id,connector_key,connector_type,connector_version,connector_status,config,
   poll_interval_minutes,created_by)
SELECT id,source_key||'-oembed','OFFICIAL_API','1','ACTIVE',
  '{"endpoint":"https://www.youtube.com/oembed","scope":"metadata_only","transcripts":false,"video_download":false}'::jsonb,
  1440,'system:webcodepath'
FROM jarviser_sources
WHERE source_key IN ('freecodecamp-youtube','harvard-cs50-youtube')
ON CONFLICT (connector_key) DO NOTHING;

WITH seed(video_id,source_key,title,summary,category,level,duration_label,creator_name) AS (
  VALUES
  ('LzMnsfqjzkA','freecodecamp-youtube','Become a Fullstack Developer from Scratch — Full Beginner Tutorial','A broad project-based route through HTML, CSS, JavaScript, Git, APIs, Node.js, databases, React, TypeScript and Next.js.','web','Beginner','Full course','freeCodeCamp.org'),
  ('876aSEUA_8c','freecodecamp-youtube','JavaScript Essentials — Foundational Skills for New Developers','Objects, prototypes, classes, Node.js modules, npm and asynchronous JavaScript.','programming','Beginner','Full course','freeCodeCamp.org'),
  ('a_iQb1lnAEQ','freecodecamp-youtube','Learn HTML & CSS — Full Course for Beginners','Build practical pages and projects while learning semantic HTML, CSS, layout, responsive design and deployment.','web','Beginner','5h+ course','freeCodeCamp.org'),
  ('kLZgQWjnUz0','freecodecamp-youtube','Learn Python — Interactive Course 2026','Start with Python fundamentals, then practise logic, loops, functions, error handling and small projects.','programming','Beginner','4h+ course','freeCodeCamp.org'),
  ('mAFoROnOfHs','freecodecamp-youtube','Git & GitHub Crash Course for Beginners 2026','Learn version control, branches, commits, merges, pull requests, safe rollback and collaboration workflows.','devops','Beginner','1h 20m','freeCodeCamp.org'),
  ('rjjES5IsPdg','freecodecamp-youtube','Learn Docker — Full DevOps Course for Deploying Apps','Containers, images, networking, volumes, Docker Compose, Dockerfiles and deployment workflows.','devops','Intermediate','6h+ course','freeCodeCamp.org'),
  ('Oe421EPjeBE','freecodecamp-youtube','Node.js and Express.js — Full Course','Learn Node fundamentals, HTTP, Express, REST APIs, middleware, routing and backend application structure.','web','Intermediate','8h+ course','freeCodeCamp.org'),
  ('26ls5lNiijk','freecodecamp-youtube','Relational Database Design — Full Course','SQL, relational modelling, keys, constraints, normalization, indexing and query optimization.','data','Intermediate','5h+ course','freeCodeCamp.org'),
  ('5tigibIvyFo','freecodecamp-youtube','AI Agents for Beginners — Architecture to a Working Agent','Explore agent architecture, tools, structured outputs, workflow automation and practical implementation.','ai','Intermediate','43m','freeCodeCamp.org'),
  ('YtHdaXuOAks','freecodecamp-youtube','Guide to Agentic AI — Build a Python Coding Agent with Gemini','Build a coding agent with tool calling, file operations, feedback loops and explicit security considerations.','webcoder','Intermediate','2h 14m','freeCodeCamp.org'),
  ('JP7ITIXGpHk','harvard-cs50-youtube','CS50P — Week 0: Functions and Variables','Harvard introduction to Python functions, variables, types and the foundations of programming.','programming','Beginner','Lecture','Harvard CS50')
)
INSERT INTO jarviser_media_assets
  (id,source_id,asset_kind,source_uri,external_asset_key,rights_status_snapshot,asset_status,metadata)
SELECT gen_random_uuid(),s.id,'VIDEO',
  'https://www.youtube.com/watch?v='||v.video_id,'youtube:'||v.video_id,
  'APPROVED','REGISTERED',
  jsonb_build_object('provider','YouTube','embedOnly',true,'metadataOnly',true,'transcriptStatus','NOT_CONNECTED')
FROM seed v
JOIN jarviser_sources s ON s.source_key=v.source_key
ON CONFLICT (source_id,external_asset_key,asset_kind) DO NOTHING;

WITH seed(video_id,source_key,title,summary,category,level,duration_label,creator_name) AS (
  VALUES
  ('LzMnsfqjzkA','freecodecamp-youtube','Become a Fullstack Developer from Scratch — Full Beginner Tutorial','A broad project-based route through HTML, CSS, JavaScript, Git, APIs, Node.js, databases, React, TypeScript and Next.js.','web','Beginner','Full course','freeCodeCamp.org'),
  ('876aSEUA_8c','freecodecamp-youtube','JavaScript Essentials — Foundational Skills for New Developers','Objects, prototypes, classes, Node.js modules, npm and asynchronous JavaScript.','programming','Beginner','Full course','freeCodeCamp.org'),
  ('a_iQb1lnAEQ','freecodecamp-youtube','Learn HTML & CSS — Full Course for Beginners','Build practical pages and projects while learning semantic HTML, CSS, layout, responsive design and deployment.','web','Beginner','5h+ course','freeCodeCamp.org'),
  ('kLZgQWjnUz0','freecodecamp-youtube','Learn Python — Interactive Course 2026','Start with Python fundamentals, then practise logic, loops, functions, error handling and small projects.','programming','Beginner','4h+ course','freeCodeCamp.org'),
  ('mAFoROnOfHs','freecodecamp-youtube','Git & GitHub Crash Course for Beginners 2026','Learn version control, branches, commits, merges, pull requests, safe rollback and collaboration workflows.','devops','Beginner','1h 20m','freeCodeCamp.org'),
  ('rjjES5IsPdg','freecodecamp-youtube','Learn Docker — Full DevOps Course for Deploying Apps','Containers, images, networking, volumes, Docker Compose, Dockerfiles and deployment workflows.','devops','Intermediate','6h+ course','freeCodeCamp.org'),
  ('Oe421EPjeBE','freecodecamp-youtube','Node.js and Express.js — Full Course','Learn Node fundamentals, HTTP, Express, REST APIs, middleware, routing and backend application structure.','web','Intermediate','8h+ course','freeCodeCamp.org'),
  ('26ls5lNiijk','freecodecamp-youtube','Relational Database Design — Full Course','SQL, relational modelling, keys, constraints, normalization, indexing and query optimization.','data','Intermediate','5h+ course','freeCodeCamp.org'),
  ('5tigibIvyFo','freecodecamp-youtube','AI Agents for Beginners — Architecture to a Working Agent','Explore agent architecture, tools, structured outputs, workflow automation and practical implementation.','ai','Intermediate','43m','freeCodeCamp.org'),
  ('YtHdaXuOAks','freecodecamp-youtube','Guide to Agentic AI — Build a Python Coding Agent with Gemini','Build a coding agent with tool calling, file operations, feedback loops and explicit security considerations.','webcoder','Intermediate','2h 14m','freeCodeCamp.org'),
  ('JP7ITIXGpHk','harvard-cs50-youtube','CS50P — Week 0: Functions and Variables','Harvard introduction to Python functions, variables, types and the foundations of programming.','programming','Beginner','Lecture','Harvard CS50')
)
INSERT INTO webcodepath_video_catalog
  (video_id,source_id,media_asset_id,title,summary,category,level,duration_label,creator_name,video_url,thumbnail_url,metadata)
SELECT v.video_id,s.id,m.id,v.title,v.summary,v.category,v.level,v.duration_label,v.creator_name,
  'https://www.youtube.com/watch?v='||v.video_id,
  'https://i.ytimg.com/vi/'||v.video_id||'/hqdefault.jpg',
  jsonb_build_object('seededBy','WEBCodePath curated starter catalogue','transcriptStatus','NOT_CONNECTED')
FROM seed v
JOIN jarviser_sources s ON s.source_key=v.source_key
JOIN jarviser_media_assets m ON m.source_id=s.id AND m.external_asset_key='youtube:'||v.video_id AND m.asset_kind='VIDEO'
ON CONFLICT (video_id) DO NOTHING;
