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
