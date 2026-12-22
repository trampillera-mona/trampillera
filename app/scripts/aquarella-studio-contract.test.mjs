import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../public/aquarella/index.html", import.meta.url), "utf8");
const client = await readFile(new URL("../public/aquarella/studio.js", import.meta.url), "utf8");
const router = await readFile(new URL("../niftyvid-router.js", import.meta.url), "utf8");
const server = await readFile(new URL("../server.js", import.meta.url), "utf8");

test("AQUARELLA studio exposes the source, prompt, parameter and output controls", () => {
  for (const id of [
    "imageInput", "sourcePreview", "prompt", "negativePrompt", "duration",
    "resolution", "aspect", "fps", "steps", "seed", "consent",
    "generateButton", "cancelButton", "resultVideo", "downloadLink",
    "pipeline", "payloadPreview"
  ]) {
    assert.match(html, new RegExp('id="' + id + '"'), "missing AQUARELLA control: " + id);
  }
});

test("AQUARELLA API mode uses the real MAGOLAMAQ WAN 2.2 adapter and validates returned video bytes", () => {
  assert.match(client, /const API = "\/api\/magolamaq\/niftyvid"/);
  assert.match(client, /API \+ "\/generate\?"/);
  assert.match(client, /consumeSse/);
  assert.match(client, /retrieveVideo/);
  assert.match(client, /response\.blob\(\)/);
  assert.match(client, /blob\.size/);
  assert.match(client, /No video is claimed/);
});

test("Local Canvas output is explicitly separated from AI inference", () => {
  assert.match(client, /MediaRecorder/);
  assert.match(client, /LOCAL CANVAS PREVIEW · NOT AI/);
  assert.match(html, /not AI inference/i);
});

test("WAN 2.2 adapter supports prompt controls, bounded settings and same-origin video delivery", () => {
  assert.match(router, /router\.post\(\s*"\/generate"/);
  assert.match(router, /router\.get\("\/video"/);
  assert.match(router, /negative_prompt/);
  assert.match(router, /maxDurationSeconds: 4\.5/);
  assert.match(router, /maxInferenceSteps: 12/);
  assert.match(router, /nativeFps: 16/);
  assert.match(router, /UniPCMultistep/);
});

test("TRAMPILLERA mounts the WAN 2.2 adapter under the expected API prefix", () => {
  assert.match(server, /app\.use\("\/api\/magolamaq\/niftyvid",\s*createNiftyVidRouter/);
});
