import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const lab = resolve(here, "../public/magolamaq-lab");
const read = name => readFileSync(resolve(lab, name), "utf8");
const html = read("index.html");
const desk = read("video-desk.js");
const adapter = read("niftyvid.js");
const css = read("niftyvid-only.css");
const router = readFileSync(resolve(here, "../niftyvid-router.js"), "utf8");

test("dedicated studio loads only the NiftyVid WAN 2.2 generation adapter", () => {
  assert.match(html, /NiftyVid WAN 2\.2/);
  assert.match(html, /niftyvid-only\.css/);
  assert.match(html, /niftyvid\.js\?v=/);
  assert.doesNotMatch(html, /model-center\.js|wan-fast\.js|wan21\.js/);
  assert.match(html, /NIFTYVID <span>WAN 2\.2<\/span>/);
});

test("Video Desk has a single locked NiftyVid WAN 2.2 model", () => {
  assert.match(desk, /value="magolamaq-wan22-i2v" selected/);
  assert.match(desk, /\$\("mvd-model"\)\.value="magolamaq-wan22-i2v"/);
  assert.match(desk, /\$\("mvd-mode"\)\.value="image-to-video"/);
  assert.match(desk, /setView\(\);\s*\}\)\(\);/);
  assert.doesNotMatch(desk, /value="local-2\.5d"|value="wan-2\.1-fast"|value="ltx-video"|value="framepack"|value="hunyuan-video-1\.5"|value="cogvideox"/);
});

test("NiftyVid adapter owns generation and requires one-shot external consent", () => {
  assert.match(adapter, /const MODEL_ID = "magolamaq-wan22-i2v"/);
  assert.match(adapter, /NIFTYVID · WAN 2\.2 Image-to-Video/);
  assert.match(adapter, /\/api\/magolamaq\/niftyvid\/generate/);
  assert.match(adapter, /mvd-nifty-consent/);
  assert.match(adapter, /consumeSse/);
  assert.match(adapter, /DOWNLOAD WAN 2\.2 MP4/);
  assert.match(adapter, /NO OUTPUT CLAIMED/);
  assert.doesNotMatch(adapter, /hf_token|HUGGING FACE ACCESS TOKEN/);
});

test("dedicated UI hides all other studio departments and model controls", () => {
  assert.match(css, /\.workspace-sidebar,\.platform-status/);
  assert.match(css, /\.app-view:not\(#magolamaq-video-desk\)/);
  assert.match(css, /\.mvd-wan-panel/);
  assert.match(css, /#mvd-prepare/);
});

test("WAN 2.2 proxy validates image uploads and streams the real provider result", () => {
  assert.match(router, /cbensimon-wan2-2-fp8da-aoti-preview2\.hf\.space/);
  assert.match(router, /gradio_api\/upload/);
  assert.match(router, /gradio_api\/call\/" \+ HF_FN_NAME/);
  assert.match(router, /express\.raw/);
  assert.match(router, /8mb/);
  assert.match(router, /text\/event-stream/);
  assert.match(router, /duration_seconds/);
  assert.match(router, /DEFAULT_NEGATIVE_PROMPT/);
});
