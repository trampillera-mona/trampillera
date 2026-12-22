# IslandofFreedom.ai

**Global Access Intelligence Platform by TRAMPILLERA MEDIA**

This application is deployed as an isolated static application directory inside the existing TRAMPILLERA web service.

## Runtime

- Public route: `/islandoffreedom/`
- Entry point: `index.html`
- Hosting: existing TRAMPILLERA Docker web service
- Static delivery: Express `public/` directory
- Mapping: Leaflet.js 1.9.4 with CARTO basemaps and OpenStreetMap attribution
- Default language: English
- Modes: GLOBAL, RESTRICTED ACCESS, FREEDOM

## Isolation and deployment

The app lives under `app/public/islandoffreedom/` and is served by the existing static middleware. It does not modify the main portal entry point, existing API routes, database schema, Dockerfile, or Render service configuration.

The application is a frontend prototype using local reference data. Provider eligibility, payment rails, partner coverage, and logistics routes are not live integrations. Map links are explicitly illustrative until populated with verified, attributable, timestamped sources.

## Verification

- Inline JavaScript syntax checked with Node.js.
- Existing Render service and deployment configuration inspected before integration.
- No payment card credentials are collected or stored.
