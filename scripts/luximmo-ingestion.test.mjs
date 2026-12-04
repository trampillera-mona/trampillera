import test from "node:test";
import assert from "node:assert/strict";
import { parsePropertyFeed, buildGalleryManifest } from "../app/luximmo-ingestion.js";

test("parses schema.org JSON-LD property, offer, address, geo and media", () => {
  const result = parsePropertyFeed({ "@context":"https://schema.org", "@graph":[{
    "@type":"Apartment", "@id":"https://agency.example/listing/42", name:"Harbour apartment",
    description:"A source-provided listing", sku:"A-42",
    offers:{ "@type":"Offer", price:"425000", priceCurrency:"EUR" },
    floorSize:{ "@type":"QuantitativeValue", value:"92", unitCode:"MTK" },
    numberOfBedrooms:3, numberOfBathroomsTotal:2,
    address:{ "@type":"PostalAddress", streetAddress:"1 Harbour Road", addressLocality:"Lisbon", addressCountry:"PT" },
    geo:{ "@type":"GeoCoordinates", latitude:"38.72", longitude:"-9.14" },
    image:Array.from({length:7},(_,i)=>"https://cdn.example/"+i+".jpg"),
    video:{ contentUrl:"https://video.example/tour.mp4" },
    virtualTourUrl:"https://tour.example/room"
  }] }, { sourceName:"Example Agency", sourceUrl:"https://agency.example/feed" });
  assert.equal(result.count,1);
  const item=result.listings[0];
  assert.equal(item.price.amount,425000);
  assert.equal(item.price.currency,"EUR");
  assert.equal(item.area.value,92);
  assert.equal(item.address.locality,"Lisbon");
  assert.deepEqual(item.geo,{latitude:38.72,longitude:-9.14,precision:"SOURCE_ASSERTED_UNVERIFIED"});
  assert.equal(item.media.images.length,7);
  assert.equal(item.provenance.status,"UNVERIFIED");
  assert.equal(item.media.videos[0].embedAllowed,false);
  assert.equal(item.media.virtualTours[0].embedAllowed,false);
});

test("rejects unsafe media URLs and duplicate images; flags missing source facts", () => {
  const result=parsePropertyFeed({ "@type":"House", name:"Sample", image:["javascript:alert(1)","https://img.example/a.jpg","https://img.example/a.jpg"] });
  const item=result.listings[0];
  assert.equal(item.media.images.length,1);
  assert.ok(item.provenance.warnings.includes("PRICE_OR_CURRENCY_MISSING"));
  assert.ok(item.provenance.warnings.includes("GALLERY_BELOW_6_IMAGES"));
  assert.equal(item.listingUrl,"");
});

test("deduplicates by external identity and limits media collections", () => {
  const entry={"@type":"Apartment",sku:"same",name:"A",image:Array.from({length:50},(_,i)=>"https://img.example/"+i)};
  const result=parsePropertyFeed([entry,{...entry,name:"duplicate"}]);
  assert.equal(result.count,1);
  assert.equal(result.listings[0].media.images.length,40);
});

test("gallery manifest does not mark unreviewed images ready", () => {
  const listing={media:{images:Array.from({length:8},(_,i)=>({url:"https://img.example/"+i,rightsStatus:"UNCONFIRMED"}))}};
  const manifest=buildGalleryManifest(listing);
  assert.equal(manifest.imageCount,8);
  assert.equal(manifest.galleryReady,false);
  assert.equal(manifest.rightsState,"REVIEW_REQUIRED");
  listing.media.images.forEach((image)=>image.rightsStatus="CLEARED");
  assert.equal(buildGalleryManifest(listing).galleryReady,true);
});
