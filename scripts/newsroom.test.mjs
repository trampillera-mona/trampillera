import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { isReusableCommonsLicense, selectCommonsImage, visualSearchTerms, buildEditorialVisualSvg } from "../app/newsroom-visuals.js";
import { normalizeReviewInput, publicNewsEligibility, validateNewsSourceUrl, normalizeLocalAudience, inferNewsCountry, inferNewsRegion, isInternationalFeedItem, buildLocalRelevance, NEWS_COUNTRIES, NEWS_LANGUAGES, extractNewsImage, isPublisherArticleUrl } from "../app/newsroom.js";

test("source URLs must be HTTPS and cannot target local or credentialed endpoints", () => {
  assert.equal(validateNewsSourceUrl("https://publisher.example/feed.xml"), true);
  assert.equal(validateNewsSourceUrl("http://publisher.example/feed.xml"), false);
  assert.equal(validateNewsSourceUrl("https://user:pass@publisher.example/feed.xml"), false);
  assert.equal(validateNewsSourceUrl("https://localhost/feed.xml"), false);
  assert.equal(validateNewsSourceUrl("https://127.0.0.1/feed.xml"), false);
});

test("public distribution requires enabled source, approved rights, verified and published item", () => {
  const base = { enabled:true, rights_status:"APPROVED", verification_status:"VERIFIED", publication_status:"PUBLISHED", image_url:"https://publisher.example/images/story.jpg", image_status:"GENERATED" };
  assert.equal(publicNewsEligibility(base), true);
  assert.equal(publicNewsEligibility({ ...base, rights_status:"PENDING_REVIEW" }), false);
  assert.equal(publicNewsEligibility({ ...base, verification_status:"UNVERIFIED" }), false);
  assert.equal(publicNewsEligibility({ ...base, publication_status:"DRAFT" }), false);
  assert.equal(publicNewsEligibility({ ...base, enabled:false }), false);
  assert.equal(publicNewsEligibility({ ...base, image_url:"" }), false);
  assert.equal(publicNewsEligibility({ ...base, image_status:"EDITORIAL_REVIEW" }), false);
});

test("publication cannot be requested without verified status", () => {
  assert.equal(normalizeReviewInput({ verificationStatus:"UNVERIFIED", publicationStatus:"PUBLISHED" }), null);
  assert.deepEqual(normalizeReviewInput({ verificationStatus:"VERIFIED", publicationStatus:"PUBLISHED", verificationNotes:"Checked against two primary sources." }), {
    verificationStatus:"VERIFIED", publicationStatus:"PUBLISHED", verificationNotes:"Checked against two primary sources."
  });
  assert.equal(normalizeReviewInput({ verificationStatus:"UNKNOWN", publicationStatus:"DRAFT" }), null);
  assert.equal(normalizeReviewInput({ verificationStatus:"PARTIALLY_VERIFIED", publicationStatus:"DRAFT" }), null);
  assert.deepEqual(normalizeReviewInput({ verificationStatus:"PARTIALLY_VERIFIED", publicationStatus:"DRAFT", verificationNotes:"One official source checked; independent corroboration pending." }), {
    verificationStatus:"PARTIALLY_VERIFIED", publicationStatus:"DRAFT", verificationNotes:"One official source checked; independent corroboration pending."
  });
});

test("Balkan local editions use local-impact framing without collapsing language identity", () => {
  for (const country of ["RS","XK","BA","ME","HR","AL","MK","SI","BG","RO"]) {
    assert.equal(normalizeLocalAudience(country), "LOCAL_IMPACT");
    assert.equal(NEWS_COUNTRIES.includes(country), true);
  }
  assert.equal(normalizeLocalAudience("WB"), "REGIONAL_CONTEXT");
  assert.equal(normalizeLocalAudience("INT"), "INTERNATIONAL_CONTEXT");
  for (const language of ["sr-Cyrl","sr-Latn","sq","bs","hr","cnr","mk","sl","bg","ro","en"]) {
    assert.equal(NEWS_LANGUAGES.includes(language), true);
  }
});


test("newsroom collector endpoints reject monitored sources until enabled and rights-approved", async () => {
  const server = await readFile(new URL("../app/server.js", import.meta.url), "utf8");
  assert.match(server, /FROM news_sources WHERE monitor_enabled=TRUE AND enabled=TRUE AND rights_status='APPROVED'/);
  assert.match(server, /FROM\s+news_sources\s+WHERE\s+source_key=\$1\s+AND\s+monitor_enabled=TRUE\s+AND\s+enabled=TRUE\s+AND\s+rights_status='APPROVED'/);
});

test("feed intake handles all unique-index conflicts without fragile index inference", async () => {
  const server = await readFile(new URL("../app/server.js", import.meta.url), "utf8");
  assert.ok(server.includes("ON CONFLICT DO NOTHING RETURNING id"));
  assert.ok(server.includes("SELECT id,image_url FROM news_items WHERE original_url=$1 AND publication_status<>'ARCHIVED' FOR UPDATE"));
  assert.ok(server.includes("GENERATED_EDITORIAL_ILLUSTRATION"));
});

test("regional feed classification distinguishes local, cross-border and world sections", () => {
  assert.equal(inferNewsCountry("Novi Sad Serbia"), "RS");
  assert.equal(inferNewsCountry("Sarajevo Bosnia and Herzegovina"), "BA");
  assert.equal(isInternationalFeedItem("World", "", "https://n1info.rs/svet/example/"), true);
  assert.equal(isInternationalFeedItem("Local municipal project", "", "https://n1info.rs/srbija/example/"), false);
  assert.match(buildLocalRelevance("LOCAL_IMPACT"), /employment.*public spending.*infrastructure/i);
  assert.match(buildLocalRelevance("REGIONAL_CONTEXT"), /cross-border effects/i);
});

test("article image metadata is extracted only as HTTPS and image lookups stay on publisher domain", () => {
  const html = '<html><head><meta property="og:image" content="/media/story.jpg"></head></html>';
  assert.equal(extractNewsImage(html,"https://publisher.example/story/1"),"https://publisher.example/media/story.jpg");
  assert.equal(extractNewsImage('<meta name="twitter:image" content="http://cdn.example/story.jpg">',"https://publisher.example/story/1"),"");
  assert.equal(isPublisherArticleUrl("https://news.publisher.example/story/1","https://publisher.example"),true);
  assert.equal(isPublisherArticleUrl("https://attacker.example/story/1","https://publisher.example"),false);
});

test("Commons image selection requires reusable licenses and a title-relevant match", () => {
  assert.equal(isReusableCommonsLicense("CC BY-SA 4.0"),true);
  assert.equal(isReusableCommonsLicense("CC BY-NC 4.0"),false);
  assert.equal(isReusableCommonsLicense("CC BY-ND 4.0"),false);
  assert.equal(isReusableCommonsLicense("Public domain"),true);
  const pages=[
    {title:"File:Serbia defence factory.jpg",imageinfo:[{thumburl:"https://upload.wikimedia.org/factory.jpg",descriptionurl:"https://commons.wikimedia.org/wiki/File:Serbia_defence_factory.jpg",extmetadata:{LicenseShortName:{value:"CC BY-SA 4.0"},Artist:{value:"Photographer A"},LicenseUrl:{value:"https://creativecommons.org/licenses/by-sa/4.0/"}}}]},
    {title:"File:Unrelated beach.jpg",imageinfo:[{thumburl:"https://upload.wikimedia.org/beach.jpg",extmetadata:{LicenseShortName:{value:"CC0"}}}]},
    {title:"File:Defence plant restricted.jpg",imageinfo:[{thumburl:"https://upload.wikimedia.org/restricted.jpg",extmetadata:{LicenseShortName:{value:"All rights reserved"}}}]}
  ];
  const selected=selectCommonsImage(pages,"Serbia defence factory expansion");
  assert.equal(selected.imageUrl,"https://upload.wikimedia.org/factory.jpg");
  assert.equal(selected.license,"CC BY-SA 4.0");
  assert.match(visualSearchTerms("Serbia defence factory expansion"),/defence factory/);
});

test("generated editorial visual is labelled and safely escapes headline markup", () => {
  const svg=buildEditorialVisualSvg({title:'Factory <script>alert("x")</script>',category:"industrial-production",region:"RS"});
  assert.match(svg,/GENERATED EDITORIAL ILLUSTRATION · NOT A PHOTOGRAPH/);
  assert.doesNotMatch(svg,/<script>/i);
  assert.match(svg,/&lt;script&gt;/);
});


test("NYONYA regional taxonomy recognises Malaysia and Southeast Asia without changing Balkan classifications", () => {
  assert.equal(NEWS_COUNTRIES.includes("MY"), true);
  assert.equal(NEWS_COUNTRIES.includes("SEA"), true);
  assert.equal(normalizeLocalAudience("MY"), "LOCAL_IMPACT");
  assert.equal(normalizeLocalAudience("SEA"), "REGIONAL_CONTEXT");
  assert.equal(inferNewsCountry("Melaka heritage tourism Malaysia"), "MY");
  assert.equal(inferNewsCountry("Singapore transport update"), "SG");
  assert.equal(inferNewsRegion("MY","Melaka heritage tourism and Jonker Street"), "Melaka");
  assert.equal(inferNewsRegion("MY","Malaysia national budget update"), "Malaysia");
  assert.equal(inferNewsRegion("INT","World aviation market update"), "International");
  assert.equal(inferNewsRegion("WB","Western Balkans regional update"), "Western Balkans");
  assert.equal(inferNewsRegion("RS","Serbia local update"), "Serbia");
  assert.equal(NEWS_LANGUAGES.includes("ms"), true);
});

test("NYONYA Malaysia-first news desks include world context without weakening publication gates", async () => {
  const page = await readFile(new URL("../app/public/nyonya/index.html", import.meta.url), "utf8");
  const migration = await readFile(new URL("../app/migrations/0030_nyonya_regional_news_sources.sql", import.meta.url), "utf8");
  const collector = await readFile(new URL("../app/scripts/collect-newsroom-feeds.mjs", import.meta.url), "utf8");
  assert.match(page, /WORLD · LOCAL PERSPECTIVE/);
  assert.match(page, /region==='WORLD'&&country==='INT'/);
  assert.match(page, /country_code\|\|''\)\.toUpperCase\(\)==='INT'/);
  assert.match(collector, /inferNewsRegion\(country,value\)/);
  assert.match(migration, /bernama-en/);
  assert.match(migration, /malaymail-malaysia/);
  assert.match(migration, /malaymail-world/);
  assert.match(migration, /FALSE,'PENDING_REVIEW'/);
});
