import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../app/public/media/", import.meta.url);
const html = await readFile(new URL("index.html", root), "utf8");
const css = await readFile(new URL("assets/css/media.css", root), "utf8");
const js = await readFile(new URL("assets/js/media.js", root), "utf8");

test("media framework shell exposes the core platform regions", () => {
  for (const token of ["topbar", "sidebar", "main-area", "right-rail", "window-layer", "window-dock", "overlay"]) {
    assert.ok(html.includes('id="' + token + '"'), "missing shell region: " + token);
  }
});

test("CINDERELLA capability studios are represented", () => {
  for (const token of ["Brand Studio", "Design System Studio", "Web & Portal Studio", "Editorial Studio", "Media Studio", "Integration & Governance"]) {
    assert.ok(html.includes(token), "missing capability: " + token);
  }
});

test("framework includes working interaction modules", () => {
  for (const token of ["createWindow", "openLanguage", "openSearch", "openWorkspaces", "renderDock", "saveWorkspace", "setTheme"]) {
    assert.ok(js.includes(token), "missing interaction: " + token);
  }
});

test("theme, localization and responsive window styles are present", () => {
  assert.match(css, /data-theme="light"/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /resize:both/);
  for (const token of ["EN:", "RU:", "SR:", "UK:", "DE:", "FR:", "ES:"]) assert.ok(js.includes(token), "missing locale: " + token);
});

test("all module routes are declared without content claims", () => {
  assert.ok(js.includes("const groups = ["));
  assert.ok(js.includes("NO CONTENT CONNECTED"));
  assert.ok(js.includes("content, feeds and services have not been connected"));
});

test("home page includes embedded player, news feed and connectable gallery",async()=>{for(const token of ['id="home-playlist"','id="news-feed-connect"','id="gallery-source-connect"','id="home-gallery"','home-media.js'])assert.ok(html.includes(token),"missing home media feature: "+token);const homeMedia=await readFile(new URL("assets/js/home-media.js",root),"utf8");for(const token of ["playlist","gallery-source-connect","news-feed-connect","localStorage"])assert.ok(homeMedia.includes(token),"missing interaction: "+token)});
test("site footer contains mini sitemap and social profile placeholders",()=>{assert.ok(html.includes('class="footer-map"'));assert.ok(html.includes('class="social-icons"'));assert.ok(html.includes("profile not configured"))});
test("navigation is a dismissible floating drawer",()=>{assert.ok(html.includes('id="nav-scrim"'));assert.ok(css.includes("body.nav-open .sidebar"));assert.ok(css.includes(".sidebar{position:fixed"))});
