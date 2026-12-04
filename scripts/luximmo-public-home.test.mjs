import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../app/public/luximmo/", import.meta.url);
const home = readFileSync(new URL("index.html", root), "utf8");
const css = readFileSync(new URL("luximmo-public.css", root), "utf8");
const homeApp = readFileSync(new URL("luximmo-public.js", root), "utf8");
const discovery = readFileSync(new URL("discover.html", root), "utf8");
const discoveryApp = readFileSync(new URL("luximmo-discovery.js", root), "utf8");
const theme = readFileSync(new URL("luximmo-theme.js", root), "utf8");
const realtor = readFileSync(new URL("luximmo-realtor.js", root), "utf8");

test("public homepage presents the full LUXIMMO platform without exposing internal admin tools", () => {
  for (const route of ["/luximmo/discover.html","/luximmo/spatial.html","/luximmo/market.html","/luximmo/property.html","/luximmo/services.html","/luximmo/account.html","/luximmo/workspace.html?view=agency","/luximmo/workspace.html?view=jarviser"]) {
    assert.ok(home.includes(route), "missing platform route: "+route);
  }
  for (const phrase of ["Property search","Spatial intelligence","Market desk","Tools & deal planning","JARVISER Realtor","One connected property journey"]) {
    assert.ok(home.toLowerCase().includes(phrase.toLowerCase()), "missing platform module: "+phrase);
  }
  assert.doesNotMatch(home,/id="capabilities"|id="property-desk"/);
  assert.equal((home.match(/class="platform-card"/g)||[]).length,8);
});

test("public navigation connects customer and professional journeys", () => {
  assert.match(home,/href="\/luximmo\/discover\.html"/);
  assert.match(home,/href="\/luximmo\/workspace\.html\?view=contact"/);
  assert.match(home,/href="\/luximmo\/workspace\.html\?view=jarviser"/);
  assert.match(home,/id="search-place"/);
});

test("property discovery remains connected as a dedicated workspace", () => {
  assert.match(home,/href="\/luximmo\/discover\.html"/);
  assert.match(discovery,/id="discovery-form"/);
  assert.match(discoveryApp,/new URLSearchParams\(location\.search\)/);
  assert.match(discoveryApp,/history\.replaceState/);
});

test("public release never fabricates active property inventory", () => {
  assert.match(discovery,/LIVE INVENTORY · NOT CONNECTED/);
  assert.match(discovery,/There are no live listings to display/);
  assert.match(discoveryApp,/No listings were returned/);
});

test("JARVISER remains reachable and the platform preserves human review", () => {
  assert.match(home,/JARVISER Realtor/);
  assert.match(home,/human review/i);
  assert.match(theme,/luximmo\.platform\.workspace\.v1/);
  assert.match(realtor,/JARVISER Realtor/);
  assert.match(css,/data-lux-theme=night/);
});

test("professional workspaces remain separate from the public storefront", () => {
  const workspace = readFileSync(new URL("workspace.html", root), "utf8");
  const workspaceApp = readFileSync(new URL("luximmo-workspaces.js", root), "utf8");
  assert.match(workspace,/luximmo-workspaces\.js/);
  assert.match(workspaceApp,/not a shared, multi-user CRM/i);
  assert.match(home,/workspace\.html\?view=agency/);
});

test("LUXIMMO spatial intelligence is integrated into the public portal", () => {
  const spatial = readFileSync(new URL("spatial.html", root), "utf8");
  assert.ok(home.includes("/luximmo/spatial.html"));
  assert.ok(home.includes("cdn.jsdelivr.net/npm/maplibre-gl@5.6.1"));
  assert.equal(home.includes("unpkg.com"), false);
  assert.ok(spatial.includes("maplibre-gl@5.6.1"));
  assert.ok(spatial.includes("tile.openstreetmap.org"));
  assert.ok(spatial.includes("nominatim.openstreetmap.org"));
  for (const region of ["Europe", "Middle East", "Americas", "Asia Pacific"]) assert.ok(spatial.includes(region));
  assert.ok(spatial.includes("UNVERIFIED"));
  assert.ok(spatial.includes("/luximmo/ingestion/"));
  assert.equal(spatial.includes("Math.random("), false);
  assert.equal(spatial.includes("unpkg.com"), false);
});

test("the complete original spatial platform is transferred and connected", () => {
  for (const feature of ["id=\"map\"","id=\"place-query\"","id=\"search-place\"","data-region=\"Europe\"","data-region=\"Middle East\"","data-region=\"Americas\"","data-region=\"Asia Pacific\"","nominatim.openstreetmap.org","tile.openstreetmap.org","id=\"feed-file\"","id=\"download-report\"","UNVERIFIED","5 MB"]) {
    assert.ok(home.includes(feature), "missing transferred platform feature: "+feature);
  }
  for (const route of ["/luximmo/discover.html","/luximmo/spatial.html","/luximmo/workspace.html?view=investment","/luximmo/property.html","/luximmo/services.html","/luximmo/account.html","/luximmo/workspace.html?view=agency","/luximmo/workspace.html?view=jarviser","/luximmo/ingestion/"]) {
    assert.ok(home.includes(route), "missing connected LUXIMMO route: "+route);
  }
  assert.match(home,/id="open-discovery"/);
  assert.match(home,/window\.location\.href='\/luximmo\/discover\.html'/);
  assert.match(home,/cdn\.jsdelivr\.net\/npm\/maplibre-gl@5\.6\.1/);
  assert.equal(home.includes("unpkg.com"),false);
  assert.equal(home.includes("Math.random("),false);
});
