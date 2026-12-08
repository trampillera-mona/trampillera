import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const pagePath = resolve(root, "app/public/defence-industry-live/regions/index.html");
const html = readFileSync(pagePath, "utf8");

test("regional workspace exposes its policy and methodology documents", () => {
  assert.match(html, /\/defence-industry-live\/regions\/geographic-register-policy\.json/);
  assert.match(html, /\/defence-industry-live\/regions\/procurement-assessment-methodology\.md/);
  assert.ok(existsSync(resolve(root, "app/public/defence-industry-live/regions/geographic-register-policy.json")));
  assert.ok(existsSync(resolve(root, "app/public/defence-industry-live/regions/procurement-assessment-methodology.md")));
});

test("country explorer filters have matching registered leads", () => {
  const regions = [...html.matchAll(/<option>([^<]+)<\/option>/g)].map((m) => m[1]);
  const cards = [...html.matchAll(/<article class="country" data-region="([^"]+)" data-sector="([^"]+)">([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, 12, "expected 12 explicitly labelled monitoring leads");
  const cardRegions = new Set(cards.map((m) => m[1]));
  const regionOptions = regions.filter((v) => ["North America","Europe","Western Balkans","Eastern Europe","Middle East","Western Asia","Asia-Pacific"].includes(v));
  for (const region of regionOptions) assert.ok(cardRegions.has(region), `region filter has no lead: ${region}`);
  for (const [, , sector] of cards) assert.ok(sector.trim().length > 0, "each lead needs a sector tag");
  assert.match(html, /filter results are not a production or capability ranking/);
});

test("SIPRI chart uses correctly scoped regional aggregates", () => {
  const dataMatch = html.match(/const regionalData=(\[[^;]+\]);/);
  assert.ok(dataMatch, "regional revenue data array missing");
  const data = JSON.parse(dataMatch[1].replace(/name:|value:|count:/g, (key) => `"${key.slice(0,-1)}":`).replace(/([{,])\s*([A-Za-z–-]+):/g, '$1"$2":'));
  const northAmerica = data.find((x) => x.name === "North America");
  assert.equal(northAmerica.value, 353);
  assert.equal(northAmerica.count, "39 companies");
  assert.match(html, /United States alone accounts for \$352bn \(38 companies\)/);
  assert.match(html, /sipri-top-100-arms-producing-and-military-services-companies-2025/);
  assert.match(html, /Do not confuse the \$353bn North American regional total with the \$352bn US-only total/);
  assert.doesNotMatch(html, /Scale leader|Growth signal|Limited sample/);
});

test("interactive explorer references required controls and avoids empty result claims", () => {
  for (const id of ["revenueChart","regionFilter","sectorFilter","countrySearch","countryCards","filterCount"]) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(html, /addEventListener\("input",filter\)/);
  assert.match(html, /addEventListener\("change",filter\)/);
  assert.match(html, /NOT CONNECTED TO A LIVE PRODUCT DATABASE/);
  assert.match(html, /Human approval remains mandatory/);
});
