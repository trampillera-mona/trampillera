# TRAMPILLERA VIDEO STUDIO V0.1

Isolated local-first creative workspace served at /video-studio/.

Included: independent HTML/CSS/JS, structured prompt composer, storyboard with reorder/remove and JSON export, Character DNA, World Library, project archive, IndexedDB persistence.

Not connected: Sora, Veo, Kling, Runway or any video provider; remote render queue; MP4 rendering; server-side project API. The UI does not claim that generation or rendering has occurred.

Isolation: no changes to the AQUARELLE page, shared server routes, database migrations, authentication, or other platform applications. Static module lives under app/public/video-studio/.

IndexedDB database: trampillera-video-studio. Stores: projects, characters, worlds. Records remain in the current browser profile and are not synchronized to the server yet.

Verify JavaScript syntax with node --check app/public/video-studio/app.js and confirm the existing app static middleware serves /video-studio/.