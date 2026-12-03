-- WEBCodePath learning orchestrator: governed learning cycles and teaching artifacts.
-- Planning/review ledgers only. No worker is enabled by this schema.
CREATE TABLE IF NOT EXISTS webcodepath_learning_cycles (
  cycle_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 180),
  status TEXT NOT NULL DEFAULT 'PLANNED' CHECK (status IN ('PLANNED','RUNNING','NEEDS_REVIEW','COMPLETED','FAILED','CANCELLED')),
  scope JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(scope)='object'),
  worker_status TEXT NOT NULL DEFAULT 'DISABLED' CHECK (worker_status IN ('DISABLED','ENABLED','PAUSED')),
  planned_task_count INTEGER NOT NULL DEFAULT 0 CHECK (planned_task_count >= 0),
  created_by TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS webcodepath_learning_cycles_status_idx ON webcodepath_learning_cycles(status, created_at DESC);
CREATE TABLE IF NOT EXISTS webcodepath_learning_tasks (
  task_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id UUID NOT NULL REFERENCES webcodepath_learning_cycles(cycle_id) ON DELETE CASCADE,
  video_id TEXT REFERENCES webcodepath_video_catalog(video_id) ON DELETE RESTRICT,
  task_type TEXT NOT NULL CHECK (task_type IN ('SOURCE_QUALIFICATION','LESSON_OUTLINE','PRACTICE_DESIGN','KNOWLEDGE_CHECK','TEACHING_PACK')),
  status TEXT NOT NULL DEFAULT 'WAITING_FOR_WORKER' CHECK (status IN ('WAITING_FOR_WORKER','RUNNING','NEEDS_REVIEW','APPROVED','REJECTED','FAILED','CANCELLED')),
  task_payload JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(task_payload)='object'),
  result JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(result)='object'),
  source_refs JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_refs)='array'),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS webcodepath_learning_tasks_cycle_idx ON webcodepath_learning_tasks(cycle_id, status, created_at);
CREATE INDEX IF NOT EXISTS webcodepath_learning_tasks_video_idx ON webcodepath_learning_tasks(video_id, task_type);
CREATE TABLE IF NOT EXISTS webcodepath_learning_artifacts (
  artifact_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id UUID REFERENCES webcodepath_learning_cycles(cycle_id) ON DELETE SET NULL,
  task_id UUID REFERENCES webcodepath_learning_tasks(task_id) ON DELETE SET NULL,
  artifact_type TEXT NOT NULL CHECK (artifact_type IN ('LESSON','EXPLANATION','PRACTICE','QUIZ','CURRICULUM','TEACHING_PACK')),
  title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 240),
  content JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(content)='object'),
  source_refs JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(source_refs)='array'),
  provenance JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(provenance)='object'),
  review_status TEXT NOT NULL DEFAULT 'DRAFT' CHECK (review_status IN ('DRAFT','NEEDS_REVIEW','APPROVED','PUBLISHED','REJECTED')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  created_by TEXT NOT NULL DEFAULT 'jarviser-orchestrator',
  reviewed_by TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS webcodepath_learning_artifacts_review_idx ON webcodepath_learning_artifacts(review_status, created_at DESC);
CREATE TABLE IF NOT EXISTS webcodepath_skill_catalog (
  skill_key TEXT PRIMARY KEY CHECK (skill_key ~ '^[a-z0-9][a-z0-9._-]{1,99}$'),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  rubric JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(rubric)='object'),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','RETIRED')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
INSERT INTO webcodepath_skill_catalog(skill_key,title,description,rubric) VALUES
 ('programming.fundamentals','Programming Fundamentals','Reasoning, variables, control flow, functions and debugging.','{"dimensions":["correctness","reasoning","readability","testing"]}'),
 ('web.frontend','Frontend Development','Semantic HTML, accessible CSS, responsive UI and browser JavaScript.','{"dimensions":["semantics","accessibility","responsive_design","maintainability"]}'),
 ('web.backend','Backend Development','HTTP APIs, validation, authentication, data access and reliability.','{"dimensions":["api_design","security","data_integrity","observability"]}'),
 ('data.sql','Data and SQL','Relational modelling, SQL queries, constraints and migrations.','{"dimensions":["modelling","query_correctness","integrity","performance"]}'),
 ('devops.delivery','Git and Delivery','Version control, CI checks, deployment, monitoring and rollback.','{"dimensions":["change_control","testing","deployment_safety","recovery"]}'),
 ('ai.orchestration','AI Orchestration','Task decomposition, tool boundaries, provenance, evaluation and human review.','{"dimensions":["task_design","tool_safety","evidence","evaluation","oversight"]}')
ON CONFLICT(skill_key) DO NOTHING;
