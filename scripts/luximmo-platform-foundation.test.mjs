import test from "node:test";
import assert from "node:assert/strict";
import { flattenEurostatJsonStat, fetchEurostatHousePriceIndex } from "../app/luximmo-platform/adapters/eurostat.js";
import { validateBoundingBox, fetchOsmContext } from "../app/luximmo-platform/adapters/osm.js";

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
 const result=await fetchEurostatHousePriceIndex({geo:"RS",fetchImpl:async(url)=>{requested=String(url);return{ok:true,json:async()=>({id:["geo","time"],size:[1,1],dimension:{geo:{category:{index:{RS:0}}},time:{category:{index:{2025:0}}}},value:[108.2]})}}});
 assert.match(requested,/prc_hpi_q/);
 assert.match(requested,/geo=RS/);
 assert.equal(result.dataset,"prc_hpi_q");
 assert.equal(result.rows[0].value,108.2);
 await assert.rejects(()=>fetchEurostatHousePriceIndex({geo:"ZZ",fetchImpl:async()=>{throw new Error("should not fetch")}}),/EUROSTAT_GEO_NOT_ALLOWED/);
});

test("OSM bounding boxes are finite, ordered and bounded",()=>{
 assert.deepEqual(validateBoundingBox([42,20,43,21]),[42,20,43,21]);
 assert.throws(()=>validateBoundingBox([42,20,46,21]),/OSM_BBOX_TOO_LARGE/);
 assert.throws(()=>validateBoundingBox([43,20,42,21]),/OSM_BBOX_OUT_OF_RANGE/);
 assert.throws(()=>validateBoundingBox([42,20,43,181]),/OSM_BBOX_OUT_OF_RANGE/);
});

test("OSM adapter issues a fixed amenity query and retains attribution",async()=>{
 let body="";
 const result=await fetchOsmContext({bbox:[42,20,43,21],fetchImpl:async(_url,options)=>{body=String(options.body);return{ok:true,json:async()=>({elements:[{type:"node",id:12,lat:42.5,lon:20.5,tags:{amenity:"school",name:"Example School"}}]})}}});
 assert.match(body,/amenity/);
 assert.match(body,/public_transport/);
 assert.equal(result.features[0].name,"Example School");
 assert.equal(result.attribution,"© OpenStreetMap contributors");
});
