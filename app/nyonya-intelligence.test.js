import test from "node:test";
import assert from "node:assert/strict";
import { NYONYA_INTELLIGENCE, resolveNyonyaWorkspace, buildNyonyaSystemPrompt } from "./nyonya-intelligence.js";

test("defines the five NYONYA workspaces", () => {
  assert.deepEqual(Object.keys(NYONYA_INTELLIGENCE.workspaces), ["guest", "administration", "staff", "management", "academy"]);
});

test("keeps NAN playful but operationally dependable", () => {
  assert.match(NYONYA_INTELLIGENCE.characters.nan.temperament, /professional and accurate/);
  assert.ok(NYONYA_INTELLIGENCE.characters.nan.guardrails.some(item => /Never invent ingredients/.test(item)));
});

test("assigns TARTUFINI knowledge stewardship duties", () => {
  assert.equal(NYONYA_INTELLIGENCE.characters.tartufini.name, "TARTUFINI");
  assert.ok(NYONYA_INTELLIGENCE.characters.tartufini.duties.includes("knowledge quality"));
});

test("guest workspace excludes private commercial and employee records", () => {
  const guest = resolveNyonyaWorkspace("guest");
  assert.ok(guest.access.includes("public_menu"));
  assert.ok(guest.denied.includes("employee_personal_data"));
  assert.ok(guest.denied.includes("supplier_costs"));
});

test("builds a workspace-specific prompt and falls back to English for unsupported locales", () => {
  const prompt = buildNyonyaSystemPrompt("guest", "ru");
  assert.match(prompt, /NAN/);
  assert.match(prompt, /TARTUFINI is the independent knowledge steward/);
  assert.match(prompt, /employee_personal_data/);
  assert.match(prompt, /Requested language code: ru/);
  assert.match(buildNyonyaSystemPrompt("academy", "fr"), /Requested language code: en/);
});

test("rejects unknown workspace keys", () => {
  assert.equal(resolveNyonyaWorkspace("owner"), null);
  assert.throws(() => buildNyonyaSystemPrompt("owner"), /valid NYONYA workspace/);
});
