import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../app/public/luximmo/", import.meta.url);
const read = (name) => readFileSync(new URL(name, root), "utf8");
const home = read("index.html");
const tools = read("luximmo-tools.js");
const realtor = read("luximmo-realtor.js");

test("LUXIMMO public entry point keeps its international real-estate identity", () => {
  assert.match(home, /LUXIMMO — International Realty/);
  assert.match(home, /TRAMPILLERA MEDIA/);
  assert.match(home, /International property discovery/);
  assert.match(home, /https:\/\/realty\.trampillera\.com\//);
});

test("regional discovery covers the declared international regions", () => {
  for (const region of ["Europe", "Middle East", "Americas", "Asia Pacific", "Africa & beyond"]) {
    assert.ok(home.includes(region), "missing regional context: " + region);
  }
  assert.match(home, /Explore by region/);
  assert.match(home, /The Greater Region/);
});

test("public capability claims distinguish partial interfaces from integrations not connected", () => {
  assert.match(home, /PARTIAL · SEARCH UI/);
  assert.match(home, /INTEGRATION REQUIRED/);
  assert.match(home, /live inventory, accounts, transactions and third-party integrations are not connected/i);
  assert.match(home, /authorised partners required/i);
});

test("affordability calculator is present and uses explicit user-entered assumptions", () => {
  for (const id of ["lux-price", "lux-deposit", "lux-rate", "lux-years"]) {
    assert.ok(home.includes('id="' + id + '"'), "missing calculator input: " + id);
    assert.ok(tools.includes('"' + id + '"') || tools.includes(id), "calculator script does not read: " + id);
  }
  assert.match(home, /Monthly affordability estimate/);
  assert.match(tools, /function calculateMortgage\(\)/);
  assert.match(tools, /addEventListener/);
});

test("saved search persistence is local and does not imply cloud sync or live listing alerts", () => {
  assert.match(tools, /luximmo\.savedSearches\.v1/);
  assert.match(tools, /localStorage/);
  assert.match(tools, /Saved on this device/);
  assert.match(tools, /cloud sync and listing alerts are not connected/);
});

test("JARVISER Realtor profile keeps model connectivity and approval boundaries explicit", () => {
  assert.match(home, /JARVISER REALTOR intelligence/);
  assert.match(realtor, /KNOWLEDGE_PACK_READY_MODEL_NOT_CONNECTED/);
  assert.match(realtor, /human must verify every attribute and approve publication/i);
  assert.match(realtor, /fetch\(API_URL/);
});
