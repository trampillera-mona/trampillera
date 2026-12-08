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

test("UN M49 importer preserves geographic hierarchy and does not infer sovereignty", async () => {
  const { parseM49Html } = await import("./import-dil-m49.mjs");
  const fixture = `
    <table><tr>
      <th>Global Code</th><th>Global Name</th><th>Region Code</th><th>Region Name</th>
      <th>Sub-region Code</th><th>Sub-region Name</th><th>Intermediate Region Code</th>
      <th>Intermediate Region Name</th><th>Country or Area</th><th>M49 Code</th>
      <th>ISO-alpha2 Code</th><th>ISO-alpha3 Code</th><th>LDC</th><th>LLDC</th><th>SIDS</th>
    </tr>
    <tr><td>001</td><td>World</td><td>150</td><td>Europe</td><td>039</td><td>Southern Europe</td><td></td><td></td><td>Serbia</td><td>688</td><td>RS</td><td>SRB</td><td></td><td></td><td></td></tr>
    <tr><td>001</td><td>World</td><td>142</td><td>Asia</td><td>030</td><td>Eastern Asia</td><td></td><td></td><td>China, Hong Kong Special Administrative Region</td><td>344</td><td>HK</td><td>HKG</td><td></td><td></td><td></td></tr>
    <tr><td>001</td><td>World</td><td></td><td></td><td></td><td></td><td></td><td></td><td>Antarctica</td><td>010</td><td>AQ</td><td>ATA</td><td></td><td></td><td></td></tr>
    </table>`;
  const data = parseM49Html(fixture, { snapshotDate: "2026-12-09" });
  assert.equal(data.recordCount, 3);
  const serbia = data.records.find((record) => record.m49.code === "688");
  assert.equal(serbia.stableId, "UN-M49-688");
  assert.equal(serbia.m49.regionName, "Europe");
  assert.equal(serbia.m49.subRegionName, "Southern Europe");
  assert.equal(serbia.iso3166.alpha2, "RS");
  assert.equal(serbia.entityType, "UN_M49_COUNTRY_OR_AREA");
  assert.equal(serbia.recognitionStatus, "NOT_ASSESSED");
  assert.equal(serbia.controlStatus, "NOT_ASSESSED");
  assert.equal(serbia.reviewState, "PENDING_EDITORIAL_REVIEW");
  const hk = data.records.find((record) => record.m49.code === "344");
  assert.equal(hk.preferredName, "China, Hong Kong Special Administrative Region");
  assert.equal(hk.entityType, "UN_M49_COUNTRY_OR_AREA");
  const antarctica = data.records.find((record) => record.m49.code === "010");
  assert.equal(antarctica.m49.regionCode, null);
  assert.equal(antarctica.iso3166.alpha3, "ATA");
  assert.match(data.classificationDisclaimer, /do not imply political or other affiliation/);
});

test("UN M49 importer rejects duplicate codes and changed or empty source layouts", async () => {
  const { parseM49Html } = await import("./import-dil-m49.mjs");
  assert.throws(() => parseM49Html("<html><body>no table</body></html>"), /Could not locate the English UNSD M49 table/);
  const header = `<tr><th>Global Code</th><th>Global Name</th><th>Region Code</th><th>Region Name</th><th>Sub-region Code</th><th>Sub-region Name</th><th>Intermediate Region Code</th><th>Intermediate Region Name</th><th>Country or Area</th><th>M49 Code</th><th>ISO-alpha2 Code</th><th>ISO-alpha3 Code</th><th>LDC</th><th>LLDC</th><th>SIDS</th></tr>`;
  const row = "<tr><td>001</td><td>World</td><td>150</td><td>Europe</td><td>039</td><td>Southern Europe</td><td></td><td></td><td>Serbia</td><td>688</td><td>RS</td><td>SRB</td><td></td><td></td><td></td></tr>";
  assert.throws(() => parseM49Html(`<table>${header}${row}${row}</table>`), /Duplicate M49 code/);
});

test("UN M49 importer ignores translated tables instead of double-counting their codes", async () => {
  const { parseM49Html } = await import("./import-dil-m49.mjs");
  const header = `<tr><th>Global Code</th><th>Global Name</th><th>Region Code</th><th>Region Name</th><th>Sub-region Code</th><th>Sub-region Name</th><th>Intermediate Region Code</th><th>Intermediate Region Name</th><th>Country or Area</th><th>M49 Code</th><th>ISO-alpha2 Code</th><th>ISO-alpha3 Code</th><th>LDC</th><th>LLDC</th><th>SIDS</th></tr>`;
  const row = "<tr><td>001</td><td>World</td><td>150</td><td>Europe</td><td>039</td><td>Southern Europe</td><td></td><td></td><td>Serbia</td><td>688</td><td>RS</td><td>SRB</td><td></td><td></td><td></td></tr>";
  const translated = `<tr><th>Code mondial</th><th>Nom mondial</th><th>Code de région</th><th>Nom de région</th><th>Code de sous-région</th><th>Nom de sous-région</th><th>Code région intermédiaire</th><th>Nom région intermédiaire</th><th>Pays ou zone</th><th>Code M49</th><th>Code ISO-alpha2</th><th>Code ISO-alpha3</th><th>PMA</th><th>PDSL</th><th>PEID</th></tr>`;
  const data = parseM49Html(`<table>${header}${row}</table><table>${translated}${row}</table>`);
  assert.equal(data.recordCount, 1);
  assert.equal(data.records[0].m49.code, "688");
});

test("geographic policy declares the M49 import pipeline and neutral review states", () => {
  const policy = JSON.parse(readFileSync(resolve(root, "app/public/defence-industry-live/regions/geographic-register-policy.json"), "utf8"));
  assert.ok(policy.classificationDimensions.entityType.includes("UN_M49_COUNTRY_OR_AREA"));
  assert.ok(policy.classificationDimensions.recognitionStatus.includes("NOT_ASSESSED"));
  assert.equal(policy.importPipeline.importer, "scripts/import-dil-m49.mjs");
  assert.equal(policy.importPipeline.initialReviewState, "PENDING_EDITORIAL_REVIEW");
  assert.ok(policy.importPipeline.command.includes("https://unstats.un.org/unsd/methodology/m49/overview/"));
  assert.ok(policy.importPipeline.safeguards.some((item) => item.includes("does not imply sovereignty")));
});

test("global M49 register page is linked and consumes the imported source dataset", () => {
  const registerPagePath = resolve(root, "app/public/defence-industry-live/regions/register/index.html");
  assert.ok(existsSync(registerPagePath), "global register page must exist");
  const registerHtml = readFileSync(registerPagePath, "utf8");
  assert.match(html, /regions\/register\//);
  assert.match(registerHtml, /m49-country-area-register\.json/);
  assert.match(registerHtml, /geographic-register-policy\.json/);
  assert.match(registerHtml, /M49 is a statistical|statistical convenience/);
  assert.match(registerHtml, /PENDING EDITORIAL REVIEW/);
  const register = JSON.parse(readFileSync(resolve(root, "app/public/defence-industry-live/regions/m49-country-area-register.json"), "utf8"));
  assert.equal(register.recordCount, register.records.length);
  assert.ok(register.recordCount >= 200);
  assert.equal(new Set(register.records.map((record) => record.m49.code)).size, register.recordCount);
  assert.ok(register.records.every((record) => record.recognitionStatus === "NOT_ASSESSED" && record.controlStatus === "NOT_ASSESSED"));
});

test("DIL operational entity policy accepts Kosovo independently of external recognition taxonomies", () => {
  const policy = JSON.parse(readFileSync(resolve(root, "app/public/defence-industry-live/regions/geographic-register-policy.json"), "utf8"));
  const kosovo = policy.seedEntitiesForEditorialReview.find((entity) => entity.id === "DIL-GEO-XK");
  assert.ok(kosovo, "Kosovo must have a stable DIL entity record");
  assert.equal(kosovo.operationalStanding, "DIL_OPERATIONALLY_ACCEPTED");
  assert.equal(kosovo.entityType, "SELF_DECLARED_POLITICAL_ENTITY");
  assert.equal(kosovo.recognitionStatus, "RECOGNITION_VARIES");
  assert.ok(kosovo.scope.includes("ordinary commercial workflow intake"));
  assert.match(kosovo.legalBoundary, /Transaction-specific documents and mandatory legal restrictions remain applicable/);
  assert.ok(policy.classificationDimensions.operationalStanding.includes("DIL_OPERATIONALLY_ACCEPTED"));
  assert.equal(policy.operationalAcceptanceRule.defaultStanding, "DIL_OPERATIONALLY_ACCEPTED");
  assert.equal(policy.operationalAcceptanceRule.recognitionPrerequisite, "NONE");
  assert.match(policy.operationalAcceptanceRule.documentTiming, /do not make documentary proof a blanket prerequisite/);
  assert.match(policy.clientPolicy.documentThreshold, /applicable law requires/);
  const registerHtml = readFileSync(resolve(root, "app/public/defence-industry-live/regions/register/index.html"), "utf8");
  assert.match(registerHtml, /DIL OPERATIONAL STANDING/);
  assert.match(registerHtml, /DIL accepts Kosovo as a separately indexed operational entity|Kosovo is accepted as a separately indexed operational entity/);
  assert.match(registerHtml, /export controls/);
});

