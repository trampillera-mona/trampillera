import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync("app/public/aquarelle/index.html", "utf8");
const client = readFileSync("app/public/aquarelle/scene-generation-studio.js", "utf8");
const server = readFileSync("app/jarviser-architect-service/server.js", "utf8");
const router = readFileSync("app/jarviser-architect-service/aquarelle-scene-studio-router.js", "utf8");
const generation = readFileSync("app/jarviser-architect-service/aquarelle-generation-router.js", "utf8");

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
assert.match(generation, /provider:"Replicate"/, "Generation status must identify the configured image/video provider adapter");
assert.match(generation, /providerConfigured:provider/, "Generation status must report provider credential availability");
assert.match(generation, /image:\{available:provider&&access&&safeModel\(imageModel\)/, "Image availability must require provider, access gate and a valid model");
assert.match(generation, /video:\{available:provider&&access&&safeModel\(videoModel\)/, "Video availability must require provider, access gate and a valid model");
assert.match(generation, /approveExternalProcessing/, "External generation must require explicit creator approval");
assert.match(router, /VOICES\.has\(voice\)/, "TTS voice must be allowlisted");
// Keep this contract aligned with the active Replicate generation adapter.
console.log("AQUARELLE Scene Studio integration checks passed.");
