import test from "node:test";
import assert from "node:assert/strict";
import { normalizeSnapshot, compareSnapshots, analyzeDependencies, analyzeCompatibility, suggestMissingComponents, createHistory, exportReport } from "../src/intelligence-engine.mjs";

const base={project:"Nextimmo",nodes:[
 {id:"registry",type:"registry",version:"1",interfaces:["registry.v1"],dependencies:[]},
 {id:"api",type:"gateway",version:"1",interfaces:["http.v1"],dependencies:["registry"]}
],edges:[{from:"api",to:"registry",interface:"registry.v1"}]};

test("identical snapshots produce empty diff",()=>{const r=compareSnapshots(base,base);assert.deepEqual(r.nodes,{added:[],removed:[],changed:[]});assert.deepEqual(r.edges,{added:[],removed:[]});});
test("detects added nodes and edges",()=>{const next={...base,nodes:[...base.nodes,{id:"audit",type:"audit-log"}],edges:[...base.edges,{from:"api",to:"audit",interface:"events.v1"}]};const r=compareSnapshots(base,next);assert.equal(r.nodes.added[0].id,"audit");assert.equal(r.edges.added.length,1);});
test("detects removed nodes and edges",()=>{const next={...base,nodes:[base.nodes[0]],edges:[]};const r=compareSnapshots(base,next);assert.equal(r.nodes.removed[0].id,"api");assert.equal(r.edges.removed.length,1);});
test("detects changed node metadata",()=>{const next={...base,nodes:base.nodes.map(n=>n.id==="api"?{...n,version:"2"}:n)};assert.equal(compareSnapshots(base,next).nodes.changed[0].id,"api");});
test("rejects duplicate identifiers",()=>{assert.throws(()=>normalizeSnapshot({nodes:[{id:"x"},{id:"x"}]}),/Duplicate node id/);});
test("detects missing dependencies",()=>{const r=analyzeDependencies({nodes:[{id:"a",dependencies:["absent"]}]});assert.equal(r.missingDependencies[0].dependency,"absent");assert.equal(r.complete,false);});
test("detects dependency cycles",()=>{const r=analyzeDependencies({nodes:[{id:"a",dependencies:["b"]},{id:"b",dependencies:["a"]}]});assert.equal(r.acyclic,false);assert.ok(r.cycles.length>0);});
test("compatible overlap is still reported but not verified",()=>{const a={project:"A",nodes:[{id:"shared",type:"api",interfaces:["http"]}]};const b={project:"B",nodes:[{id:"shared",type:"api",interfaces:["http"]}]};const r=analyzeCompatibility([a,b]);assert.equal(r.overlaps.length,1);assert.equal(r.status,"UNVERIFIED");});
test("incompatible cross-project interfaces are detected",()=>{const a={project:"A",nodes:[{id:"shared",type:"db",interfaces:["sql"]}]};const b={project:"B",nodes:[{id:"shared",type:"queue",interfaces:["events"]}]};assert.equal(analyzeCompatibility([a,b]).incompatible.length,1);});
test("missing-component suggestions are explicitly heuristic and unverified",()=>{const r=suggestMissingComponents({nodes:[{id:"api",type:"gateway"}]});assert.ok(r.length);assert.ok(r.every(x=>x.heuristic&&x.status==="UNVERIFIED"));});
test("history is append-only and records snapshot hashes",()=>{const h=createHistory();h.append("created",base);h.append("updated",base);assert.equal(h.list().length,2);assert.equal(h.list()[0].sequence,1);assert.match(h.list()[0].snapshotHash,/^[a-f0-9]{64}$/);});
test("report exports as valid JSON",()=>{const value={status:"UNVERIFIED",report:compareSnapshots(base,base)};assert.deepEqual(JSON.parse(exportReport(value)),value);});
