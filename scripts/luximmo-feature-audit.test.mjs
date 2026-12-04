import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../app/public/luximmo/index.html", import.meta.url), "utf8");
const server = readFileSync(new URL("../app/server.js", import.meta.url), "utf8");
const tools = readFileSync(new URL("../app/public/luximmo/luximmo-tools.js", import.meta.url), "utf8");
const audit = readFileSync(new URL("../docs/audits/LUXIMMO_FEATURE_COVERAGE_AUDIT_2026-12-04.md", import.meta.url), "utf8");

test("LUXIMMO page exposes the audited client and agency capability catalog", () => {
  for (const phrase of ["For buyers, renters & sellers", "For agents & agencies", "Interactive maps", "CRM", "Rosreestr", "virtual staging"]) {
    assert.ok(html.toLowerCase().includes(phrase.toLowerCase()), "missing UI capability: " + phrase);
  }
});

test("browser tools are explicitly local and do not imply live inventory", () => {
  assert.match(html, /LOCAL TOOL · NO SERVER STORAGE/);
  assert.match(html, /manual input/i);
  assert.match(tools, /localStorage/);
  assert.match(tools, /Estimated monthly total/);
});

test("feature audit marks external integrations honestly", () => {
  assert.match(audit, /INTEGRATION REQUIRED/);
  assert.match(audit, /no live property inventory/i);
  assert.match(audit, /not model fine-tuning/i);
});

test("realty hostname serves LUXIMMO only at its own root path", () => {
  assert.match(server, /app\.get\(\["\/","\/index\.html"\],[\s\S]{0,500}realty\.trampillera\.com/);
  assert.match(server, /sendFile\(path\.join\(PUBLIC_DIR,"luximmo","index\.html"\)/);
  assert.match(server, /app\.use\(express\.static\(path\.join\(__dirname,"public"\)/);
  assert.match(html, /src="\/luximmo\/luximmo-tools\.js"/);
  assert.match(html, /src="\/luximmo\/luximmo-realtor\.js"/);
});


const platform = readFileSync(new URL("../app/public/luximmo/luximmo-platform.js", import.meta.url), "utf8");

test("CINDERELLA-inspired property desk uses a typed reactive event bus and local state machine", () => {
  assert.match(html, /src="\/luximmo\/luximmo-platform\.js"/);
  assert.match(platform, /class ReactiveEventBus/);
  assert.match(platform, /EVENT_TYPES/);
  assert.match(platform, /TRANSITIONS/);
  assert.match(platform, /READY_FOR_REVIEW/);
  assert.match(platform, /listing:created/);
  assert.match(platform, /search:changed/);
  assert.match(platform, /workspace:changed/);
});

test("property desk filters and cross-element summaries are explicitly device-local", () => {
  assert.match(platform, /luximmo\.platform\.workspace\.v1/);
  assert.match(platform, /localStorage/);
  assert.match(platform, /Copy shareable search URL/);
  assert.match(platform, /Export local records/);
  assert.match(platform, /liveInventory: false/);
  assert.match(platform, /mapProvider: false/);
  assert.match(platform, /sharedCRM: false/);
  assert.match(platform, /No external listings are being simulated/);
});

test("property desk escapes user-entered values by rendering them as text nodes", () => {
  assert.match(platform, /heading\.textContent = record\.title/);
  assert.match(platform, /document\.createTextNode\(text\(value\)\)/);
  assert.match(platform, /Source URL must be a valid HTTP or HTTPS address/);
});


const workspaceHtml = readFileSync(new URL("../app/public/luximmo/workspace.html", import.meta.url), "utf8");
const workspaceApp = readFileSync(new URL("../app/public/luximmo/luximmo-workspaces.js", import.meta.url), "utf8");
const theme = readFileSync(new URL("../app/public/luximmo/luximmo-theme.js", import.meta.url), "utf8");

test("LUXIMMO restores global day/night mode and persists the selected theme", () => {
  assert.match(html, /data-lux-theme-toggle/);
  assert.match(html, /html\[data-lux-theme="night"\]/);
  assert.match(html, /src="\/luximmo\/luximmo-theme\.js"/);
  assert.match(theme, /luximmo\.platform\.workspace\.v1/);
  assert.match(theme, /luximmo:theme-change/);
});

test("navigation opens independent LUXIMMO workspace windows instead of scrolling the landing page", () => {
  assert.match(html, /workspace\.html\?view=search" target="_blank"/);
  assert.match(html, /workspace\.html\?view=agency" target="_blank"/);
  assert.match(html, /workspace\.html\?view=jarviser" target="_blank"/);
  assert.match(html, /workspace\.html\?view=investment" target="_blank"/);
  assert.match(workspaceHtml, /id="workspace-nav"/);
  assert.match(workspaceHtml, /luximmo-workspaces\.js/);
  assert.match(platform, /window\.open\("\/luximmo\/workspace\.html\?/);
});

test("standalone agency workspace provides a device-local lead pipeline with explicit boundaries", () => {
  assert.match(workspaceApp, /luximmo\.crm\.local\.v1/);
  assert.match(workspaceApp, /NEW.*CONTACTED.*QUALIFIED.*VIEWING.*OFFER.*WON.*LOST/);
  assert.match(workspaceApp, /Export local CSV/);
  assert.match(workspaceApp, /not a shared, multi-user CRM/i);
  assert.match(workspaceHtml, /luximmo-realtor\.js/);
});
