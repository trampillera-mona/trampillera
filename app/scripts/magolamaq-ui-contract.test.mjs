import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const lab = resolve(here, "../public/magolamaq-lab");
const read = (name) => readFileSync(resolve(lab, name), "utf8");
const html = read("index.html");
const files = [
  "app.js", "platform.js", "production.js", "model-center.js",
  "video-desk.js", "wan-fast.js", "wan21.js", "niftyvid.js", "character-rig.js",
  "puppet-composer.js", "character-extraction.js"
];
const sources = Object.fromEntries(files.map(name => [name, read(name)]));
const allSource = Object.values(sources).join("\n");

test("main studio loads Video Desk before the WAN Fast adapter", () => {
  const desk = html.indexOf('src="./video-desk.js');
  const wan = html.indexOf('src="./wan-fast.js');
  assert.ok(desk >= 0, "Video Desk script is included");
  assert.ok(wan > desk, "WAN Fast adapter follows Video Desk");
  assert.match(html, /type="module" src="\.\/wan-fast\.js/);
});

test("all literal DOM id references resolve to an HTML or generated id", () => {
  const ids = new Set();
  for (const source of [html, ...Object.values(sources)]) {
    for (const match of source.matchAll(/\bid=["']([A-Za-z][\w-]*)["']/g)) ids.add(match[1]);
    for (const match of source.matchAll(/\.id\s*=\s*["']([A-Za-z][\w-]*)["']/g)) ids.add(match[1]);
  }
  const missing = new Set();
  for (const [file, source] of Object.entries(sources)) {
    const refs = [
      ...source.matchAll(/\$\(["']([A-Za-z][\w-]*)["']\)/g),
      ...source.matchAll(/getElementById\(["']([A-Za-z][\w-]*)["']\)/g),
      ...source.matchAll(/querySelector\(["']#([A-Za-z][\w-]*)/g)
    ];
    for (const ref of refs) if (!ids.has(ref[1])) missing.add(file + " -> #" + ref[1]);
  }
  assert.deepEqual([...missing], []);
});

test("WAN Fast call uses the live Space's nine-input I2V contract", () => {
  const wan = sources["wan-fast.js"];
  assert.match(wan, /app\.predict\("\/generate_video",\s*payload\)/);
  assert.match(wan, /const payload\s*=\s*\[\s*imageRef,\s*prompt,\s*steps,\s*desk\.querySelector\("#mvd-negative"\)/);
  assert.match(wan, /duration,\s*Number\(\$\("mvd-fast-guidance"\)\.value\),\s*Number\(\$\("mvd-fast-guidance2"\)\.value\),\s*seed,/);
});

test("WAN Fast requires API verification and consumes consent per upload", () => {
  const wan = sources["wan-fast.js"];
  assert.match(wan, /if\(!connected\)[\s\S]*mvd-fast-check["\)\]]*\.click\(\)/);
  assert.match(wan, /\$\("mvd-fast-consent"\)\.checked=false/);
  assert.match(wan, /disabled=!connected/);
  assert.match(wan, /CHECK WAN SPACE API/);
  assert.match(wan, /window\.confirm\("WAN 2\.2 Fast runs on an external Hugging Face GPU/);
  assert.match(wan, /\.mvd-fast-panel\{display:none!important\}/);
});

test("Model Center probes ComfyUI first and labels inference as unverified", () => {
  const model = sources["model-center.js"];
  assert.match(model, /CHECK COMFYUI \/system_stats/);
  assert.match(model, /\["\/system_stats",\s*"\/health"\]/);
  assert.match(model, /MODEL WEIGHTS \/ WORKFLOW \/ INFERENCE NOT VERIFIED/);
});

test("local render controls never label the browser renderer as neural inference", () => {
  const desk = sources["video-desk.js"];
  assert.match(desk, /GENERATE VIDEO · LOCAL 2\.5D/);
  assert.match(desk, /NOT AI INFERENCE/);
  assert.match(desk, /mvd-prepare/);
  assert.match(desk, /mvd-download-job/);
});

test("primary Generate Video action follows the selected model", () => {
  const desk = sources["video-desk.js"];
  assert.match(desk, /value="local-2\.5d"/);
  assert.match(desk, /value="wan-2\.2-fast"/);
  assert.match(desk, /mvd-model"\)\.addEventListener\("change", updateMode\)/);
  assert.match(desk, /selected==="wan-2\.2-fast".*wanButton\.click\(\)/s);
  assert.match(desk, /selected!=="local-2\.5d"/);
  assert.match(sources["wan-fast.js"], /#mvd-fast-generate\{display:none\}/);
});

test("Camera and Stereo inspector tabs switch their own control panes", () => {
  const page = read("index.html");
  const app = sources["app.js"];
  assert.match(page, /id="cameraTab"[^>]*data-inspector-tab="camera"/);
  assert.match(page, /id="stereoTab"[^>]*data-inspector-tab="stereo"/);
  assert.match(page, /data-inspector-pane="camera"/);
  assert.match(page, /data-inspector-pane="stereo" hidden/);
  assert.match(app, /querySelectorAll\("\[data-inspector-tab\]"\)/);
  assert.match(app, /pane\.hidden=pane\.dataset\.inspectorPane!==selected/);
});

test("TRAMPILLERA MEDIA watermark is burned into local render frames", () => {
  assert.match(sources["app.js"], /TRAMPILLERA MEDIA/);
  assert.match(sources["app.js"], /ctx\.fillRect\(markX,markY/);
  assert.match(sources["app.js"], /ctx\.fillText\(markText/);
});

test("WAN Fast export is withheld until watermark transcoding succeeds", () => {
  const wan = sources["wan-fast.js"];
  assert.match(wan, /async function watermarkVideo\(sourceUrl\)/);
  assert.match(wan, /TRAMPILLERA MEDIA/);
  assert.match(wan, /WATERMARK VERIFIED/);
  assert.match(wan, /APPLY TRAMPILLERA MEDIA WATERMARK/);
  assert.match(wan, /watermarkVideo\(videoUrl\)/);
  assert.match(wan, /DOWNLOAD WATERMARKED VIDEO/);
  assert.doesNotMatch(wan, /OPEN \/ SAVE GENERATED MP4/);
});

test("WAN 2.1 Fast uses the public no-token manual handoff", () => {
  const desk = sources["video-desk.js"];
  const wan = sources["wan21.js"];
  assert.match(desk, /value="wan-2\.1-fast"/);
  assert.match(desk, /WAN 2\.1 FAST · CAUSVID · 480P/);
  assert.match(desk, /selected==="wan-2\.1-fast"[\s\S]*multimodalart\/wan2-1-fast/);
  assert.match(wan, /https:\/\/huggingface\.co\/spaces\/multimodalart\/wan2-1-fast/);
  assert.match(wan, /OPEN PUBLIC WAN 2\.1 GENERATOR/);
  assert.match(wan, /DOWNLOAD SELECTED IMAGE/);
  assert.match(wan, /COPY SCENE PROMPT/);
  assert.match(wan, /No Hugging Face API token is requested or stored/i);
  assert.match(wan, /does not upload files automatically/i);
  assert.doesNotMatch(wan, /hf_token|app\.predict|HUGGING FACE ACCESS TOKEN/);
});

test("MAGOLAMAQ WAN 2.2 adapter runs through a same-origin proxy with one-shot consent", () => {
  const page = read("index.html");
  const adapter = sources["niftyvid.js"];
  assert.match(page, /src="\.\/niftyvid\.js\?v=/);
  assert.match(adapter, /magolamaq-wan22-i2v/);
  assert.match(adapter, /MAGOLAMAQ · WAN 2\.2 I2V · PUBLIC GPU/);
  assert.match(adapter, /\/api\/magolamaq\/niftyvid\/generate/);
  assert.match(adapter, /mvd-nifty-consent/);
  assert.match(adapter, /consumeSse/);
  assert.match(adapter, /DOWNLOAD WAN 2\.2 MP4/);
  assert.match(adapter, /NO OUTPUT CLAIMED/);
  assert.doesNotMatch(adapter, /hf_token|HUGGING FACE ACCESS TOKEN/);
});

test("MAGOLAMAQ WAN 2.2 server proxy validates image uploads and uses the public Space contract", () => {
  const router = readFileSync(resolve(here, "../niftyvid-router.js"), "utf8");
  assert.match(router, /cbensimon-wan2-2-fp8da-aoti-preview2\.hf\.space/);
  assert.match(router, /gradio_api\/upload/);
  assert.match(router, /gradio_api\/call\/" \+ HF_FN_NAME/);
  assert.match(router, /express\.raw/);
  assert.match(router, /8mb/);
  assert.match(router, /text\/event-stream/);
  assert.match(router, /duration_seconds/);
  assert.match(router, /DEFAULT_NEGATIVE_PROMPT/);
});
