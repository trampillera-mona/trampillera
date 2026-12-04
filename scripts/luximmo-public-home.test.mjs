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

test("public homepage presents customer journeys rather than internal admin tools", () => {
  for (const phrase of ["Buy property","Rent property","Sell or let","Invest","Develop","What are you looking for?","For the people who make it happen"]) {
    assert.ok(home.toLowerCase().includes(phrase.toLowerCase()), "missing public journey: "+phrase);
  }
  assert.doesNotMatch(home,/id="capabilities"|id="property-desk"/);
});

test("public navigation opens independent customer and professional pages", () => {
  assert.match(home,/discover\.html\?intent=BUY" target="_blank"/);
  assert.match(home,/workspace\.html\?view=contact" target="_blank"/);
  assert.ok(homeApp.includes('window.open("/luximmo/discover.html'));
});

test("search criteria are carried into a separate discovery workspace", () => {
  assert.match(home,/id="public-search"/);
  assert.match(discovery,/id="discovery-form"/);
  assert.match(discoveryApp,/new URLSearchParams\(location\.search\)/);
  assert.match(discoveryApp,/history\.replaceState/);
});

test("public release never fabricates active property inventory", () => {
  assert.match(discovery,/LIVE INVENTORY · NOT CONNECTED/);
  assert.match(discovery,/There are no live listings to display/);
  assert.match(discoveryApp,/No listings were returned/);
});

test("day/night theme and JARVISER remain available without exposing internal control tools", () => {
  assert.match(home,/data-lux-theme-toggle/);
  assert.match(home,/luximmo-theme\.js/);
  assert.match(home,/luximmo-realtor\.js/);
  assert.match(theme,/luximmo\.platform\.workspace\.v1/);
  assert.match(realtor,/JARVISER Realtor/);
  assert.match(css,/data-lux-theme=night/);
});

test("professional workspaces remain separate from the public storefront", () => {
  const workspace = readFileSync(new URL("workspace.html", root), "utf8");
  const workspaceApp = readFileSync(new URL("luximmo-workspaces.js", root), "utf8");
  assert.match(workspace,/luximmo-workspaces\.js/);
  assert.match(workspaceApp,/not a shared, multi-user CRM/i);
  assert.match(home,/workspace\.html\?view=agency" target="_blank"/);
});

test("LUXIMMO spatial intelligence is integrated into the public portal", () => {
  const spatial = readFileSync(new URL("spatial.html", root), "utf8");
  assert.match(home, /luximmo\\/spatial\\.html/);
  assert.match(spatial, /maplibre-gl@5\\.6\\.1/);
  assert.match(spatial, /tile\\.openstreetmap\\.org/);
  assert.match(spatial, /nominatim\\.openstreetmap\\.org/);
  assert.match(spatial, /Europe/);
  assert.match(spatial, /Middle East/);
  assert.match(spatial, /Americas/);
  assert.match(spatial, /Asia Pacific/);
  assert.match(spatial, /UNVERIFIED/);
  assert.match(spatial, /luximmo\\/ingestion\\//);
  assert.doesNotMatch(spatial, /Math\\.random\\s*\\(/);
  assert.doesNotMatch(spatial, /unpkg\\.com/);
});
