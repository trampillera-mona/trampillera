# WEBCodePath — JARVISER Learning Orchestrator

**Status:** Foundation schema and authenticated planning API. Worker execution is disabled.
**Principle:** NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.

## Purpose

WEBCodePath is the learning and teaching surface for the JARVISER ecosystem. It combines a growing, paginated catalogue with a governed learning pipeline that can turn permitted source material into reviewed lessons, explanations, practice tasks, quizzes and reusable teaching packs.

## Learning loop

1. Discover and register a source through the JARVISER source registry.
2. Check connector state, source rights and allowed uses.
3. Capture metadata and, only through authorized access, captions/transcripts or user/creator-provided material.
4. Extract objectives, concepts, prerequisites and evidence references.
5. Draft explanations, exercises and assessments with model/provider/version provenance.
6. Evaluate output for correctness, coverage, attribution, uncertainty, accessibility and level.
7. Send candidate artifacts to human review.
8. Publish only approved artifacts; retain version history and rollback path.
9. Use learner feedback and regression evaluations to improve future drafts.

## Orchestrator responsibilities

- Plan learning cycles from active sources with approved rights and active connectors.
- Decompose a source into bounded tasks.
- Track waiting tasks, attempts, results, source references and review states.
- Create teaching artifacts: lessons, explanations, practice, quizzes, curricula and teaching packs.
- Maintain a shared skill catalogue and evaluation rubrics.
- Support scoped teaching instances for WEBCodePath, WebCoder and other authorized JARVISER agents.

## Safety and learning boundaries

- Current implementation creates plans and durable task records only. No worker consumes these tasks yet.
- Current video parser remains YouTube oEmbed metadata only; no transcript extraction, speech recognition, frame analysis or video-content understanding is active.
- Public availability is not permission to download, redistribute or train on content.
- Client-specific data remains isolated by default; cross-client learning requires explicit opt-in and data minimization.
- Model confidence is not truth. Every generated artifact must preserve source references and uncertainty.
- No automatic production promotion, publication, account actions or model-weight changes.
- Human approval remains mandatory for publication and promotion of shared knowledge.

## API

All routes are administrator-authenticated:
- GET /api/webcodepath/orchestrator/overview
- GET /api/webcodepath/orchestrator/cycles
- POST /api/webcodepath/orchestrator/cycles
- GET /api/webcodepath/orchestrator/artifacts

A created cycle is PLANNED; its tasks are WAITING_FOR_WORKER. These are not executed tasks.
