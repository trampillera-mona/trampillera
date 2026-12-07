# AQUARELLE STUDIO — Project Data Model v1

**Status:** Design specification; not yet implemented as a server API or database schema.  
**Date:** 2026-12-07  
**Branch:** `feat/aquarelle-louis-atelje-integration`

## 1. Design decision

A project is the durable creative container. Scripts, scenes, shots, storyboard frames, camera intent and assets belong to a project and must be versioned together through explicit references.

The current browser localStorage draft is a temporary prototype. This document does not claim cloud persistence, user authentication, database migration or synchronization.

## 2. Canonical project record

```json
{
  "schemaVersion": 1,
  "id": "project_uuid",
  "title": "Untitled Production",
  "type": "short_film",
  "status": "draft",
  "creativeBrief": {
    "logline": "",
    "summary": "",
    "genre": [],
    "tone": [],
    "audience": "",
    "visualDirection": ""
  },
  "script": {
    "id": "script_uuid",
    "version": 1,
    "format": "screenplay",
    "content": "",
    "updatedAt": "ISO-8601"
  },
  "scenes": [],
  "storyboard": {
    "version": 1,
    "frames": []
  },
  "cameraPlan": {
    "movement": "static",
    "lens": "35mm",
    "lighting": "golden_hour"
  },
  "assetIds": [],
  "createdAt": "ISO-8601",
  "updatedAt": "ISO-8601"
}
```

IDs and timestamps above are examples of field shape, not actual records.

## 3. Entity contracts

### Project
- `id`: immutable UUID.
- `ownerId` / `tenantId`: assigned by authenticated server context; never trusted from a browser payload.
- `title`, `type`, `status`: validated metadata.
- `creativeBrief`: structured creative intent.
- `currentVersion`: active project revision.
- `createdAt`, `updatedAt`, `archivedAt`: server timestamps.

### Script
- `id`, `projectId`, `version`, `format`, `content`, `createdAt`, `updatedAt`.
- Save creates a revision or uses explicit optimistic concurrency; silent overwrites are not acceptable.
- Script text is user content, not executable markup.

### Scene
- `id`, `projectId`, `sequence`, `heading`, `location`, `timeOfDay`, `summary`, `scriptRange`, `status`.
- Sequence is explicit and reorderable; IDs remain stable when scenes move.

### Shot
- `id`, `sceneId`, `sequence`, `shotType`, `cameraMovement`, `lens`, `framing`, `durationEstimate`, `action`, `soundNotes`.
- Camera intent is planning metadata until a real camera/render/provider adapter consumes it.

### StoryboardFrame
- `id`, `projectId`, `sceneId`, `shotId`, `sequence`, `description`, `cameraNotes`, `assetId`, `source`, `createdAt`, `updatedAt`.
- `source` distinguishes `user`, `sample`, `imported`, `ai_generated`.
- A sample or prompt-only frame must not be presented as an AI-generated image.

### Asset
- `id`, `projectId`, `ownerId`, `kind`, `mimeType`, `sizeBytes`, `checksum`, `storageKey`, `version`, `provenance`, `licence`, `createdAt`.
- Binary content is stored in object storage; metadata and ownership are stored in the database.
- Browser object URLs are temporary previews and are never stored as durable asset URLs.

## 4. Project lifecycle

Allowed initial lifecycle:
- `draft`
- `development`
- `production`
- `review`
- `approved`
- `completed`
- `published`
- `archived`

Transitions must be validated server-side. `approved` and `published` require explicit human approval records. A status label alone is not proof of external publication.

## 5. Local prototype migration

The current key `aquarelle-local-drafts` contains a legacy array of `{title,type,brief,createdAt}` objects. When the next local project model is implemented:
1. Read defensively; malformed storage returns a recoverable empty state and visible warning.
2. Assign a client-generated UUID to legacy records that lack IDs.
3. Map `brief` to `creativeBrief.summary`.
4. Initialize empty script, scenes, storyboard, camera plan and asset ID collections.
5. Preserve original timestamps where valid; otherwise assign a safe local timestamp.
6. Write the new schema to a versioned key only after successful conversion.
7. Keep the legacy key until the new data has been read back and validated.
8. Do not imply local data has been backed up or synced.

## 6. Future server API boundary

Proposed endpoints; not implemented:
- `GET /api/aquarelle/projects`
- `POST /api/aquarelle/projects`
- `GET /api/aquarelle/projects/:projectId`
- `PATCH /api/aquarelle/projects/:projectId`
- `POST /api/aquarelle/projects/:projectId/versions`
- `PUT /api/aquarelle/projects/:projectId/script`
- `POST /api/aquarelle/projects/:projectId/scenes`
- `POST /api/aquarelle/projects/:projectId/storyboard/frames`
- `PATCH /api/aquarelle/projects/:projectId/storyboard/frames/:frameId`

Every endpoint requires authentication, project-level authorization, input validation, request-size limits, audit logging and concurrency control. The server derives owner/tenant identity from the authenticated session. No API should trust client-supplied owner IDs.

## 7. Persistence decision gate

Do not add a database to the shared Atelje Gea JARVISER service as an incidental shortcut. Before server persistence:
- inspect available Render Postgres resources and ownership;
- decide whether AQUARELLE receives an isolated database/schema and explicit credentials;
- estimate free-tier limits and backup/retention requirements;
- review migration/rollback strategy;
- confirm the project service boundary and auth model;
- keep the current local-only mode available as a clearly labelled fallback.

## 8. Acceptance criteria

- Create, open, rename and archive a project.
- Save/reload script and storyboard after browser reload.
- Reorder scenes/shots without losing stable IDs.
- Validate version conflicts and malformed data.
- Confirm unauthorized users cannot list or read another project's data.
- Confirm project data survives server restart once server persistence is enabled.
- Verify assets by checksum and media probe; no browser object URL is treated as persistent storage.
- Record test fixtures, expected results, actual results and commit.

Until these criteria pass, the feature register must remain PARTIAL or UI ONLY as appropriate.
