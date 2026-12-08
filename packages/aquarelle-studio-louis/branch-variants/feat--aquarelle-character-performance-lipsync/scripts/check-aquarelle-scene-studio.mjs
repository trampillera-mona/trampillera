import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync("app/public/aquarelle/index.html", "utf8");
const client = readFileSync("app/public/aquarelle/scene-generation-studio.js", "utf8");
const server = readFileSync("app/jarviser-architect-service/server.js", "utf8");
const router = readFileSync("app/jarviser-architect-service/aquarelle-scene-studio-router.js", "utf8");

assert.match(html, /id="sceneStudioPanel"/, "Scene Studio panel must be present");
assert.match(html, /scene-generation-studio\.js/, "Scene Studio client must be loaded");
assert.match(html, /id="sceneImageInput"/, "Image input must be present");
assert.match(html, /id="sceneMotionPrompt"/, "Motion prompt must be present");
assert.match(html, /id="sceneDialogueRows"/, "Character dialogue editor must be present");
assert.match(client, /sceneExternalConsent/, "Video submission must require explicit external processing consent");
assert.match(client, /AquarelleMediaVault\.importBlob/, "Generated assets must import into the local Media Vault");
assert.match(client, /encodeWav/, "Dialogue lines must be assembled into a WAV file");
assert.match(server, /createAquarelleSceneStudioRouter/, "Scene Studio router must be mounted");
assert.match(router, /nxdev-org-tts\.hf\.space/, "TTS proxy must use the documented public Kokoro Space");
assert.match(router, /zerogpu-aoti/, "Provider status must check the selected public Wan Space");
assert.match(router, /VOICES\.has\(voice\)/, "TTS voice must be allowlisted");
console.log("AQUARELLE Scene Studio integration checks passed.");
