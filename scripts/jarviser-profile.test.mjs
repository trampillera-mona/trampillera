import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildArchitectSystemPrompt,
  buildProjectBrief,
  validateArchitectChatInput
} from "../app/jarviser-architect/assistant-core.js";

const atelje = JSON.parse(readFileSync(new URL("../app/jarviser-architect/profiles/atelje-gea.json", import.meta.url), "utf8"));
const luximmo = JSON.parse(readFileSync(new URL("../app/jarviser-architect/profiles/luximmo-realtor.json", import.meta.url), "utf8"));

test("Atelje Gea profile remains independently scoped", () => {
  const prompt = buildArchitectSystemPrompt(atelje);
  assert.match(prompt, /ATELJE_GEA/);
  assert.match(prompt, /architect/i);
  assert.doesNotMatch(prompt, /LUXIMMO_REALTOR/);
});

test("LUXIMMO profile includes real-estate and reusable JARVISER skill guidance", () => {
  const prompt = buildArchitectSystemPrompt(luximmo);
  assert.match(prompt, /LUXIMMO_REALTOR/);
  assert.match(prompt, /property marketing and social media management/i);
  assert.match(prompt, /architecture, development and spatial design/i);
  assert.match(prompt, /human approval/i);
  assert.match(prompt, /client.*isolated/i);
});

test("project briefs retain the active profile identity", () => {
  const result = buildProjectBrief({ projectType: "Residential purchase" }, "LUXIMMO_REALTOR");
  assert.equal(result.ok, true);
  assert.equal(result.brief.profileId, "LUXIMMO_REALTOR");
  assert.match(result.brief.text, /for LUXIMMO/);
  assert.doesNotMatch(result.brief.text, /Atelje Gea/);
});

test("LUXIMMO locale codes are accepted without weakening message validation", () => {
  const result = validateArchitectChatInput({ message: "Compare two properties", locale: "de" });
  assert.equal(result.ok, true);
  assert.equal(result.value.locale, "de");
  assert.equal(validateArchitectChatInput({ message: "" }).ok, false);
});
