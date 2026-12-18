import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../public/aquarelle/opentv-workbench.html", import.meta.url), "utf8");
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(match => match[1]).join("\n");

test("OpenTV workbench is a standalone AQUARELLE page", () => {
  assert.match(html, /OPEN TV · CINEMA WORKBENCH/);
  assert.match(html, /id="view-workbench"/);
  assert.match(html, /id="shotList"/);
  assert.match(html, /id="videoLane"/);
});

test("workbench labels all external engines as not connected", () => {
  assert.match(html, /ENGINE NOT CONNECTED/);
  assert.match(html, /NOT INSTALLED · NOT CONNECTED/);
  assert.match(html, /No AI image or video has been generated/);
  assert.match(html, /no engine requests made/);
});

test("workbench script parses and contains no external dispatch calls", () => {
  assert.ok(script.length > 0, "inline workbench script must exist");
  assert.doesNotThrow(() => new vm.Script(script));
  assert.doesNotMatch(script, /\bfetch\s*\(|XMLHttpRequest|WebSocket/);
});

test("workbench exposes local shot editing and JSON shot-list export", () => {
  assert.match(script, /newShotBtn/);
  assert.match(script, /applyShot/);
  assert.match(script, /aquarelle-shot-list\.json/);
  assert.match(script, /localStorage/);
});
