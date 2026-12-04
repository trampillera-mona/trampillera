import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../app/public/luximmo/index.html", import.meta.url), "utf8");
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
