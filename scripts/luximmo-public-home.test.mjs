import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../app/public/luximmo/", import.meta.url);
const read = (name) => readFileSync(new URL(name, root), "utf8");
const home = read("index.html");
const spatial = read("spatial.html");
const discovery = read("discover.html");
const discoveryApp = read("luximmo-discovery.js");
const workspace = read("workspace.html");
const workspaceApp = read("luximmo-workspaces.js");
const ingestion = read("ingestion.html");
const realtor = read("luximmo-realtor.js");

test("NEXUS homepage is branded as the LUXIMMO by TRAMPILLERA MEDIA entry point", () => {
  assert.match(home, /LUXIMMO OS/);
  assert.match(home, /TRAMPILLERA MEDIA/);
  assert.match(home, /luximmo-capability-directory/);
});

test("all existing customer and professional modules are linked from the capability directory", () => {
  for (const route of [
    "/luximmo/discover.html", "/luximmo/spatial.html",
    "/luximmo/workspace.html?view=investment", "/luximmo/property.html",
    "/luximmo/services.html", "/luximmo/account.html",
    "/luximmo/workspace.html?view=agency", "/luximmo/workspace.html?view=jarviser",
    "/luximmo/ingestion.html"
  ]) assert.ok(home.includes(route), "missing connected route: " + route);
  for (const module of ["discover","spatial","market","property-media","services","account","agency","jarviser","ingestion"]) {
    assert.ok(home.includes('data-luximmo-module="' + module + '"'), "missing module card: " + module);
  }
});

test("sample inventory and sample analytics are never presented as verified live data", () => {
  assert.match(home, /ILLUSTRATIVE SAMPLE PORTFOLIO/);
  assert.match(home, /not live inventory/i);
  assert.match(home, /not sourced market statistics/i);
  assert.match(home, /ILLUSTRATIVE_SAMPLE_NOT_VERIFIED/);
  assert.doesNotMatch(home, /Math\.random\(/);
  assert.doesNotMatch(home, /LIVE VIEWERS/);
  assert.doesNotMatch(home, /newItems.*verified residences/i);
});

test("ingestion opens the protected review desk instead of simulating a feed", () => {
  assert.match(home, /CONTROLLED LISTING INGESTION/);
  assert.match(home, /href="\/luximmo\/ingestion\.html"/);
  assert.match(home, /does not crawl portals/i);
  assert.match(ingestion, /\/api\/luximmo\/ingestion\/status/);
  assert.match(ingestion, /UNVERIFIED/);
  assert.match(ingestion, /does not crawl portals or fetch URLs/i);
  assert.doesNotMatch(home, /Content Parser Simulation/);
});

test("Spatial Intelligence connects to the existing MapLibre and OpenStreetMap workspace", () => {
  assert.match(home, /href="\/luximmo\/spatial\.html"/);
  assert.match(spatial, /maplibre-gl@5\.6\.1/);
  assert.match(spatial, /tile\.openstreetmap\.org/);
  assert.match(spatial, /nominatim\.openstreetmap\.org/);
  for (const region of ["Europe","Middle East","Americas","Asia Pacific"]) assert.ok(spatial.includes(region));
  assert.match(spatial, /UNVERIFIED/);
});

test("property discovery remains connected as a dedicated workspace", () => {
  assert.match(home, /href="\/luximmo\/discover\.html"/);
  assert.match(discovery, /id="discovery-form"/);
  assert.match(discoveryApp, /new URLSearchParams\(location\.search\)/);
  assert.match(discoveryApp, /history\.replaceState/);
  assert.match(discovery, /LIVE INVENTORY · NOT CONNECTED/);
});

test("professional workspaces remain distinguished from a shared cloud CRM", () => {
  assert.match(home, /workspace\.html\?view=agency/);
  assert.match(home, /workspace\.html\?view=jarviser/);
  assert.match(workspace, /luximmo-workspaces\.js/);
  assert.match(workspaceApp, /not a shared, multi-user CRM/i);
  assert.match(realtor, /JARVISER Realtor/);
  assert.match(realtor, /KNOWLEDGE_PACK_READY_MODEL_NOT_CONNECTED/);
});

test("property media and financial tools are presented with accurate implementation boundaries", () => {
  const property = read("property.html");
  const services = read("services.html");
  assert.match(home, /Video, 360° and interactive 3D require authorized provider integrations/i);
  assert.match(home, /Mortgage and rental-yield scenarios/i);
  assert.match(property, /floor/i);
  assert.match(services, /mortgage/i);
  assert.match(services, /yield/i);
});

test("CSV export creates a client-side file and labels sample data provenance", () => {
  assert.match(home, /luximmo-sample-portfolio\.csv/);
  assert.match(home, /ILLUSTRATIVE_SAMPLE_NOT_VERIFIED/);
  assert.match(home, /URL\.createObjectURL/);
});
