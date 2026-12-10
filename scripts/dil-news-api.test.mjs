import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../app/public/defence-industry-live/index.html", import.meta.url), "utf8");
const balkans = readFileSync(new URL("../app/public/defence-industry-live/balkans/index.html", import.meta.url), "utf8");
const dossier = readFileSync(new URL("../app/public/defence-industry-live/article/index.html", import.meta.url), "utf8");

test("DIL consumes the shared Classic Portal public newsroom API", () => {
  assert.match(html, /https:\/\/trampillera\.com\/api\/v1\/news/);
  assert.match(html, /credentials:\s*["']omit["']/);
  for (const field of ["title", "summary", "original_url", "published_at", "image_url", "category", "region_tags", "source_name"]) {
    assert.ok(html.includes("item." + field), "DIL mapping must consume " + field);
  }
  assert.match(html, /VERIFIED_AND_PUBLISHED/);
  assert.match(html, /APPROVED_AND_ENABLED/);
});

test("Balkans desk is available from the main navigation and filters the shared newsroom", () => {
  assert.match(html, /href="\/balkans\/">BALKANS NEWS/);
  assert.match(html, /OPEN FULL BALKANS NEWS DESK/);
  assert.match(html, /id="balkans"/);
  assert.match(html, /id="balkansNewsItems"/);
  for (const tag of ["southern-serbia", "kosovo-metohija", "serbia", "western-balkans", "regional"]) {
    assert.ok(html.includes('"'+tag+'"'), "missing Balkans region tag: " + tag);
  }
  assert.match(html, /Balkans News &(?:amp;)? Industry Desk/);
  assert.match(html, /APPROVED BALKANS COVERAGE/);
});

test("DIL footer contains social sharing icons and Google Maps with a full-map link", () => {
  assert.match(html, /class="footer-social"/);
  for (const network of ["LinkedIn", "Facebook", "Share on X", "Telegram", "WhatsApp"]) {
    assert.ok(html.includes('aria-label="' + network + '"') || html.includes('title="' + network + '"'), "missing social network " + network);
  }
  assert.match(html, /maps\.google\.com\/maps\?q=Vranje/);
  assert.match(html, /www\.google\.com\/maps\/search/);
  assert.match(html, /OPEN FULL GOOGLE MAP/);
});

test("existing six publisher RSS monitoring panels remain intact and separate", () => {
  for (const id of ["air", "naval", "space", "unmanned", "industry", "global"]) {
    assert.match(html, new RegExp('id:"' + id + '"'));
  }
  assert.match(html, /api\.rss2json\.com/);
  assert.match(html, /refreshNewsFeeds\(true\)/);
  assert.match(html, /UNVERIFIED/);
  assert.match(html, /SHARED_MONITOR_API/);
  assert.match(html, /MONITORING_ONLY/);
  assert.match(html, /refreshMonitoringNews/);
});

test("dedicated Balkans desk restores the editorial stream, image cards and independent research dossiers", () => {
  assert.match(balkans, /BALKANS NEWS/);
  assert.ok(balkans.includes("https://trampillera.com/api/v1/news?limit=100"));
  assert.doesNotMatch(balkans, /api\/v1\/news\/monitor\?region=balkans/);
  assert.match(balkans, /EDITORIAL SOURCE WATCH/);
  assert.match(balkans, /OPEN FULL RESEARCH DOSSIER/);
  assert.match(balkans, /window\.open\(dossierUrl/);
  assert.match(balkans, /return "\/article\/\?"/);
  assert.match(dossier, /max-height:520px/);
  assert.match(dossier, /id="heroMedia"/);
  assert.match(dossier, /Universal research dossier/);
  assert.match(balkans, /image_url:/);
  assert.match(balkans, /image_credit:/);
  assert.match(balkans, /image_license:/);
  assert.match(balkans, /image_source_url:/);
  assert.match(balkans, /source_rights_status/);
  assert.match(balkans, /credentials:"omit"/);
  assert.match(balkans, /id="countryFilter"/);
  assert.match(balkans, /id="languageFilter"/);
  assert.match(balkans, /LOCAL IMPACT EDITION/);
  assert.match(balkans, /item\.language_code/);
  assert.match(balkans, /item\.country_code/);
  for (const code of ["GR","TR"]) assert.ok(balkans.includes(`value="${code}"`));
  for (const language of ["el","tr"]) assert.ok(balkans.includes(`value="${language}"`));
  for (const locale of ["en", "sr-Cyrl", "sr-Latn", "sq", "bs", "hr", "cnr", "mk", "sl"]) {
    assert.ok(balkans.includes('value="' + locale + '"'), "missing language option " + locale);
  }
  for (const region of ["southern-serbia", "kosovo-metohija", "western-balkans", "bosnia-herzegovina", "north-macedonia"]) {
    assert.ok(balkans.includes('data-region="' + region + '"') || balkans.includes('value="' + region + '"'), "missing regional desk " + region);
  }
  for (const topic of ["defence", "energy", "industry", "infrastructure", "politics", "security", "technology", "economy", "society", "science"]) {
    assert.ok(balkans.includes('data-topic="' + topic + '"'), "missing topic desk " + topic);
  }
  assert.match(balkans, /UNVERIFIED/);
  assert.match(balkans, /NO SIMULATED SUCCESS/);
  assert.match(balkans, /OPEN FULL GOOGLE MAP/);
});
