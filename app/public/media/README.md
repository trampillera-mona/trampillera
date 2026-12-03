# TRAMPILLERA MEDIA — Universal Media Framework

**CINDERELLA-based interface foundation · v1.0**

A standalone, static, multi-page-style media framework shell for TRAMPILLERA MEDIA. This project combines the CINDERELLA enterprise design-system foundation with a large public media portal and a separate professional-intelligence context.

## Runtime boundary

- Static frontend only: no Express runtime, PostgreSQL connection, production credentials or PAY LAB dependency.
- Designed to deploy as an independent Render Static Site from `app/public/media`.
- Browser-local preferences use localStorage: theme, language, bookmarks, workspace layouts and notes.
- No external news feeds, content ingestion, machine translation provider, authentication, real-time collaboration, publishing, advertising or payment operations are connected.
- User-supplied media URLs are loaded only in the visitor's browser player; no server-side URL fetching is performed.

## Included shell

- Persistent top navigation, editorial sidebar, control rail, footer and responsive mobile navigation.
- Public News and Professional Intelligence contexts.
- Twelve editorial verticals with a registry of section destinations.
- CINDERELLA capability entry points: Brand Studio, Design System Studio, Web & Portal Studio, Editorial Studio, Media Studio, Integration & Governance.
- Theme controls: Night, Day and System.
- Interface localization: English, Russian, Serbian, Ukrainian, German, French and Spanish.
- Global module search, bookmarks, recent navigation and local preferences.
- Multi-window workspace with draggable, resizable, maximizable and minimizable windows.
- Multiple local workspaces with saved window layouts.
- Independent player, gallery viewer, translation desk and notes windows.
- Empty states clearly disclose that content and connected services are not configured.

## Routes and module groups

World & Public Affairs; Business & Economy; Defence Industry; Maritime & Black Sea; Technology & Science; Culture & Society; Investigations & Analysis; Multimedia; Special Projects; Regions & Local; Media Day / Media Night; Community & Services.

Additional shell destinations include Newsroom, Verification Desk, Monitoring Desk, Entity Registry, Media Archive, Search, Authors, Analytics, Distribution, Advertising, Partner Center and Administration.

## Verification

Run from repository root:

```sh
node --check app/public/media/assets/js/media.js
node --test scripts/media-framework.test.mjs
```

GitHub Actions runs the same checks for changes to this framework.

## Design and governance

- CINDERELLA supplies shared design-system and platform-engineering principles.
- TRAMPILLERA MEDIA is the public media experience built on that foundation.
- Professional Intelligence remains a distinct product context.
- A planned or disconnected capability is never represented as operational.
- **NO SIMULATED SUCCESS. ONLY VERIFIED RESULTS.**
- JARVISER assists human work; the final editorial decision remains with the editor.
