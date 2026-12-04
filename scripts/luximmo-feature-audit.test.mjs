import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../app/public/luximmo/", import.meta.url);
const home = readFileSync(new URL("index.html", root), "utf8");
const internal = readFileSync(new URL("internal-tools.html", root), "utf8");
const server = readFileSync(new URL("../app/server.js", import.meta.url), "utf8");
const platform = readFileSync(new URL("luximmo-platform.js", root), "utf8");
const workspaceHtml = readFileSync(new URL("workspace.html", root), "utf8");
const workspaceApp = readFileSync(new URL("luximmo-workspaces.js", root), "utf8");
const theme = readFileSync(new URL("luximmo-theme.js", root), "utf8");

test("public LUXIMMO route is isolated to the realty hostname and static assets remain served", () => {
  assert.match(server, /app\.get\(\["\/","\/index\.html"\],[\s\S]{0,500}realty\.trampillera\.com/);
  assert.match(server, /sendFile\(path\.join\(PUBLIC_DIR,"luximmo","index\.html"\)/);
  assert.match(server, /app\.use\(express\.static\(path\.join\(__dirname,"public"\)/);
  assert.match(home, /LUXIMMO/);
});

test("internal property desk and local tools remain available on a separate route", () => {
  assert.match(internal, /id="capabilities"/);
  assert.match(internal, /luximmo-tools\.js/);
  assert.match(internal, /luximmo-platform\.js/);
  assert.match(platform, /class ReactiveEventBus/);
  assert.match(platform, /EVENT_TYPES/);
  assert.match(platform, /TRANSITIONS/);
  assert.match(platform, /liveInventory: false/);
  assert.match(platform, /No external listings are being simulated/);
});

test("property desk local state and evidence-safe rendering are preserved", () => {
  assert.match(platform, /luximmo\.platform\.workspace\.v1/);
  assert.match(platform, /localStorage/);
  assert.match(platform, /Copy shareable search URL/);
  assert.match(platform, /Export local records/);
  assert.match(platform, /heading\.textContent = record\.title/);
  assert.match(platform, /document\.createTextNode\(text\(value\)\)/);
  assert.match(platform, /Source URL must be a valid HTTP or HTTPS address/);
});

test("NEXUS homepage retains its dark luxury visual system while workspaces retain shared theme preference", () => {
  assert.match(home, /--bg-base:\s*#0b0d10/);
  assert.match(home, /--accent:\s*#e5c17b/);
  assert.match(home, /html\.light-theme/);
  assert.match(internal, /data-lux-theme-toggle/);
  assert.match(workspaceHtml, /theme-toggle/);
  assert.match(theme, /luximmo\.platform\.workspace\.v1/);
  assert.match(theme, /luximmo:theme-change/);
});

test("professional workspace and JARVISER remain separate from the public storefront", () => {
  assert.match(workspaceHtml, /id="workspace-nav"/);
  assert.match(workspaceHtml, /luximmo-workspaces\.js/);
  assert.match(workspaceApp, /internal-tools\.html#property-desk/);
  assert.match(workspaceApp, /not a shared, multi-user CRM/i);
  assert.match(workspaceApp, /Export local CSV/);
  assert.match(workspaceHtml, /luximmo-realtor\.js/);
});
