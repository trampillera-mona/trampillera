# MAGOLAMAQ Studio v1.0

An isolated creative workspace shell at `/magolamaq-studio/`.

## Scope
- Responsive studio interface inspired by cinematic creative software.
- Workspace navigation: Create, Projects, Storyboard, Digital Worlds, Virtual Camera, Sound & Stereo, Post-production.
- Local project records and storyboard cards stored in browser localStorage.
- Camera setup notes can be attached to the most recent project.
- Existing Cinema & Stereo Engine v0.2 remains unchanged at `/magolamaq-lab/` and is linked from the studio.

## Honest capability boundary
This is a production-workspace prototype, not an AI image/video generator. AI generation, a true 3D virtual camera, a full nonlinear editing timeline, and a production rendering backend are not connected. The existing browser Cinema & Stereo Engine provides its current 2.5D image motion and procedural stereo audio/video export functions, subject to browser support.

## Deployment
The folder is static content under `app/public`; no server routes, database, service configuration, or unrelated application modules are changed.

## Storage
Project and storyboard data currently live in the user's browser session storage area (localStorage). They are not synchronized to the TRAMPILLERA database or cloud.
