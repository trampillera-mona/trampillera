import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { flattenEurostatJsonStat, fetchEurostatHousePriceIndex } from "../app/luximmo-platform/adapters/eurostat.js";
import { validateBoundingBox, fetchOsmContext } from "../app/luximmo-platform/adapters/osm.js";
import { retrieveLuximmoKnowledge } from "../app/luximmo-platform/knowledge.js";

test("Eurostat JSON-stat values are flattened with geography and period dimensions",()=>{
 const rows=flattenEurostatJsonStat({
  id:["geo","time","unit"],size:[2,2,1],
  dimension:{
   geo:{category:{index:{RS:0,DE:1}}},
   time:{category:{index:{2024:0,2025:1}}},
   unit:{category:{index:{I15_Q:0}}}
  },
  value:[101.2,104.4,110.1,113.8]
 });
 assert.equal(rows.length,4);
 assert.deepEqual(rows[0],{geographyCode:"RS",period:"2024",value:101.2,unit:"I15_Q",dimensions:{geo:"RS",time:"2024",unit:"I15_Q"}});
});

test("Eurostat adapter restricts geography and records dataset provenance",async()=>{
 let requested;
 const result=await fetchEurostatHousePriceIndex({geo:"LU",fetchImpl:async(url)=>{requested=String(url);return{ok:true,json:async()=>({id:["geo","time"],size:[1,1],dimension:{geo:{category:{index:{LU:0}}},time:{category:{index:{2025:0}}}},value:[108.2]})}}});
 assert.match(requested,/prc_hpi_q/);
 assert.match(requested,/geo=LU/);
 assert.equal(result.dataset,"prc_hpi_q");
 assert.equal(result.geography,"LU");
 assert.equal(result.rows[0].value,108.2);
 await assert.rejects(()=>fetchEurostatHousePriceIndex({geo:"ZZ",fetchImpl:async()=>{throw new Error("should not fetch")}}),/EUROSTAT_GEO_NOT_ALLOWED/);
 await assert.rejects(()=>fetchEurostatHousePriceIndex({geo:"RS",fetchImpl:async()=>{throw new Error("should not fetch")}}),/EUROSTAT_GEO_NOT_ALLOWED/);
});

test("OSM bounding boxes are finite, ordered and bounded",()=>{
 assert.deepEqual(validateBoundingBox([42,20,43,21]),[42,20,43,21]);
 assert.throws(()=>validateBoundingBox([42,20,46,21]),/OSM_BBOX_TOO_LARGE/);
 assert.throws(()=>validateBoundingBox([43,20,42,21]),/OSM_BBOX_OUT_OF_RANGE/);
 assert.throws(()=>validateBoundingBox([42,20,43,181]),/OSM_BBOX_OUT_OF_RANGE/);
});

test("OSM adapter issues a fixed amenity query and retains attribution",async()=>{
 let body="";
 const result=await fetchOsmContext({bbox:[42,20,43,21],fetchImpl:async(_url,options)=>{body=String(options.body);return{ok:true,text:async()=>JSON.stringify({elements:[{type:"node",id:12,lat:42.5,lon:20.5,tags:{amenity:"school",name:"Example School"}}]})}}});
 assert.match(body,/amenity/);
 assert.match(body,/public_transport/);
 assert.equal(result.features[0].name,"Example School");
 assert.equal(result.attribution,"© OpenStreetMap contributors");
});

test("platform migration, schemas and access policy are present and conservative",()=>{
 const migration=readFileSync(new URL("../app/migrations/0019_luximmo_property_data_platform.sql",import.meta.url),"utf8");
 const propertySchema=JSON.parse(readFileSync(new URL("../app/luximmo-platform/schemas/property-record.schema.json",import.meta.url),"utf8"));
 const marketSchema=JSON.parse(readFileSync(new URL("../app/luximmo-platform/schemas/market-observation.schema.json",import.meta.url),"utf8"));
 const access=readFileSync(new URL("../app/luximmo-platform/ACCESS-CONTROL-MATRIX.md",import.meta.url),"utf8");
 for(const table of ["luximmo_source_registry","luximmo_properties","luximmo_property_history","luximmo_property_media","luximmo_market_observations","luximmo_spatial_features","luximmo_sync_runs","luximmo_role_permissions","luximmo_orchestration_jobs"]) assert.match(migration,new RegExp("CREATE TABLE IF NOT EXISTS "+table));
 assert.equal(propertySchema.properties.verification_status.default,undefined);
 assert.equal(propertySchema.properties.media.type,"array");
 assert.equal(marketSchema.properties.price_basis.enum.includes("TRANSACTION"),true);
 assert.match(access,/deny-by-default/i);
 assert.match(access,/JARVISER REALTOR/);
 assert.match(access,/administrator-only/);
});

test("JARVISER Realtor uses the platform gateway, domain context and browser voice APIs",()=>{
 const server=readFileSync(new URL("../app/server.js",import.meta.url),"utf8");
 const widget=readFileSync(new URL("../app/public/luximmo/luximmo-realtor.js",import.meta.url),"utf8");
 const spatial=readFileSync(new URL("../app/public/luximmo/spatial.html",import.meta.url),"utf8");
 assert.match(server,/createLuximmoPlatformRouter/);
 assert.match(server,/domain==="LUXIMMO_REALTOR"/);
 assert.match(server,/LUXIMMO DATA CONTEXT/);
 assert.match(widget,/const API_URL = "\/api\/ai\/chat"/);
 assert.match(widget,/domain:"LUXIMMO_REALTOR"/);
 assert.match(widget,/SpeechRecognition/);
 assert.match(widget,/speechSynthesis/);
 assert.match(spatial,/luximmo-osm-context-points/);
 assert.match(spatial,/api\/luximmo\/platform\/spatial\/context/);
});

test("role enforcement is server-side and employee grants are tenant-scoped",()=>{
 const access=readFileSync(new URL("../app/luximmo-platform/access-control.js",import.meta.url),"utf8");
 const service=readFileSync(new URL("../app/luximmo-platform/service.js",import.meta.url),"utf8");
 const adminDesk=readFileSync(new URL("../app/private/luximmo-data-governance.html",import.meta.url),"utf8");
 assert.match(access,/luximmo_user_role_assignments/);
 assert.match(access,/luximmo_role_permissions/);
 assert.match(access,/expires_at IS NULL OR a.expires_at>NOW\(\)/);
 assert.match(service,/requirePermission\("sync.run"\)/);
 assert.match(service,/requirePermission\("source.read"\)/);
 assert.match(service,/router.post\("\/roles\/assign",requireAdmin/);
 assert.match(adminDesk,/employee role assignment/i);
});

test("JARVISER retrieves only approved knowledge and expands Russian domain keywords",async()=>{
 const market=await retrieveLuximmoKnowledge("Как отличить цену объявления от цены сделки?");
 assert.ok(market.some(item=>item.file.includes("MARKET-DATA-METHODOLOGY")));
 assert.ok(market.every(item=>!item.file.includes("07-evaluation")));
 const rights=await retrieveLuximmoKnowledge("права на фото и медиа для объекта недвижимости");
 assert.ok(rights.some(item=>item.file.includes("MEDIA-RIGHTS-CHECKLIST")));
});

test("property lifecycle import is persistent and public reads are review-gated",()=>{
 const service=readFileSync(new URL("../app/luximmo-platform/service.js",import.meta.url),"utf8");
 assert.match(service,/router.post\("\/properties\/import",requirePermission\("sync.run"\)/);
 assert.match(service,/UNVERIFIED','DRAFT','UNCONFIRMED'/);
 assert.match(service,/publication_status='PUBLISHED'/);
 assert.match(service,/luximmo_property_history/);
});

test("Serbia RGZ public summary is exposed with attribution without clearing rights review",()=>{
 const service=readFileSync(new URL("../app/luximmo-platform/service.js",import.meta.url),"utf8");
 const migration=readFileSync(new URL("../app/migrations/0031_luximmo_serbia_rgz_public_summary.sql",import.meta.url),"utf8");
 assert.match(service,/serbia-rgz-quarterly-house-price-index/);
 assert.match(service,/public_statistical_summary/);
 assert.match(service,/source_documentation_url/);
 assert.match(service,/reuse rights remain under review/i);
 assert.match(migration,/access_model='OPEN'/);
 assert.match(migration,/rights_status='UNREVIEWED'/);
 assert.match(migration,/attribution_required/);
});
