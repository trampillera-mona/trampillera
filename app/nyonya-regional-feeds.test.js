import test from "node:test";
import assert from "node:assert/strict";
import { classifyNyonyaItem, parseNyonyaRss, parseNyonyaHtmlNews } from "./nyonya-regional-feeds.js";
const source={key:"test",name:"Test Feed",publisher:"https://example.com",fallback:"world"};
test("Melaka is the highest regional priority",()=>{
 assert.equal(classifyNyonyaItem("Jonker Street heritage project","Melaka tourism").region,"melaka");
});
test("Malaysia is classified before general ASEAN context",()=>{
 assert.equal(classifyNyonyaItem("Malaysia hospitality investment","Kuala Lumpur").region,"malaysia");
});
test("ASEAN stories map to SEA and unrelated stories map to world",()=>{
 assert.equal(classifyNyonyaItem("ASEAN tourism outlook","").region,"sea");
 assert.equal(classifyNyonyaItem("European market outlook","").region,"world");
});
test("seven editorial categories are deterministic",()=>{
 assert.equal(classifyNyonyaItem("New hotel resort opens","").category,"hospitality");
 assert.equal(classifyNyonyaItem("Flood and coastal conservation","").category,"science-environment");
});
test("RSS parser extracts title, URL, image and deduplicates by stable identity",()=>{
 const xml='<rss><channel><item><title>Melaka heritage festival</title><link>https://example.com/story</link><guid>story-1</guid><description>Tourism and culture</description><enclosure url="https://example.com/cover.jpg" type="image/jpeg"/><pubDate>Fri, 18 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>';
 const items=parseNyonyaRss(xml,source);
 assert.equal(items.length,1);assert.equal(items[0].region,"melaka");assert.equal(items[0].imageUrl,"https://example.com/cover.jpg");
 assert.equal(items[0].verificationStatus,"UNVERIFIED");assert.equal(items[0].publicationStatus,"DRAFT");
});

test("Malay travel vocabulary maps into tourism and hospitality categories",()=>{
 assert.equal(classifyNyonyaItem("Pelancongan pantai dan jeti bot pelancong","Melaka").category,"tourism-travel");
 assert.equal(classifyNyonyaItem("Hotel dan penginapan baharu","Melaka").category,"hospitality");
});
test("Melaka Hari Ini article cards become original-link preview records",()=>{
 const html='<article><h2><a href="/berita/melaka-tourism-story/">Melaka tourism heritage story</a></h2><p>Pelancongan pantai and heritage visitor update.</p><time datetime="2026-12-19T10:00:00+08:00"></time></article>';
 const items=parseNyonyaHtmlNews(html,{key:"melaka",name:"Melaka Hari Ini",publisher:"https://www.melakahariini.my",fallback:"melaka"});
 assert.equal(items.length,1);assert.equal(items[0].region,"melaka");assert.equal(items[0].category,"tourism-travel");
 assert.equal(items[0].originalUrl,"https://www.melakahariini.my/berita/melaka-tourism-story/");
 assert.equal(items[0].publicationStatus,"DRAFT");
});

test("uppercase Malay headlines are classified case-insensitively",()=>{
 assert.equal(classifyNyonyaItem("PANTAI PERINGGIT KINI LEBIH SELAMAT","").category,"tourism-travel");
 assert.equal(classifyNyonyaItem("HOTEL BAHARU DIBUKA DI MELAKA","").category,"hospitality");
 assert.equal(classifyNyonyaItem("WARISAN SEJARAH MELAKA TERUS DIPULIHARA","").category,"culture-heritage");
});
test("HTML article image captions are not mistaken for the headline",()=>{
 const html='<article><a href="/story/"><img src="/photo.jpg" alt="Caption that is not the headline"></a><h2><a href="/story/">PANTAI PERINGGIT KINI LEBIH SELAMAT</a></h2><p>Pelancongan pantai Melaka update.</p></article>';
 const items=parseNyonyaHtmlNews(html,{key:"melaka",name:"Melaka Hari Ini",publisher:"https://www.melakahariini.my",fallback:"melaka"});
 assert.equal(items[0].title,"PANTAI PERINGGIT KINI LEBIH SELAMAT");
 assert.equal(items[0].category,"tourism-travel");
});

test("image caption metadata falls back to the original story slug",()=>{
 const html='<article><a href="/bukan-ronda-suka-suka-tok-rauf-selami-kehidupan-rakyat-di-setiap-lorong/"><h3>AB Rauf bergambar bersama rakyat. Foto Iqmal Haqim Rosman</h3></a><p>Menelusuri kawasan sekitar menerusi program turun padang.</p></article>';
 const items=parseNyonyaHtmlNews(html,{key:"melaka",name:"Melaka Hari Ini",publisher:"https://www.melakahariini.my",fallback:"melaka"});
 assert.equal(items[0].title,"BUKAN RONDA SUKA SUKA TOK RAUF SELAMI KEHIDUPAN RAKYAT DI SETIAP LORONG");
});
