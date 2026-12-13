import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root = new URL("../app/public/luximmo-legacy/", import.meta.url);
const html = readFileSync(new URL("index.html", root), "utf8");
const i18n = readFileSync(new URL("luximmo-i18n.js", root), "utf8");
const extension = readFileSync(new URL("luximmo-assets-extension.js", root), "utf8");

test("legacy page retains its existing core sections and controls", () => {
  for (const id of [
    "featured-properties", "properties-grid", "spatial-explorer",
    "map-canvas-container", "market-analytics", "ingestion-engine",
    "professional-workspace", "theme-toggle-btn", "utility-currency-select"
  ]) assert.ok(html.includes('id="' + id + '"') || html.includes("id='" + id + "'"), `Missing legacy element: ${id}`);
});

test("legacy loads its existing 12-language core before the additive extension", () => {
  const locales = ["en","fr","de","nl","lb","ru","uk","sr","es","it","pt","ar"];
  assert.match(i18n, /const LOCALES=\[\["en"/);
  for (const locale of locales) assert.ok(i18n.includes('["' + locale + '"'), `Missing locale ${locale}`);
  const i18nAt = html.indexOf('src="/luximmo-legacy/luximmo-i18n.js"');
  const extensionAt = html.indexOf('src="/luximmo-legacy/luximmo-assets-extension.js"');
  assert.ok(i18nAt >= 0 && extensionAt > i18nAt, "Extension must load after the existing locale core");
  for (const locale of locales) assert.ok(extension.includes(locale + ":{"), `Extension has no localized copy for ${locale}`);
});

test("new extension is additive and does not claim live inventory", () => {
  assert.match(extension, /insertBefore\(section,anchor\)/);
  assert.match(extension, /immovable/);
  assert.match(extension, /movable/);
  assert.match(extension, /BENELUX/);
  assert.match(extension, /no live listings connected|no live inventory/i);
  assert.match(html, /luximmo-assets-extension\.js/);
});
