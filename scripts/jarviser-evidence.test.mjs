import test from "node:test";
import assert from "node:assert/strict";
import { retrieveJARVISEREvidence, formatJARVISEREvidenceContext } from "../app/jarviser-evidence.js";

test("short queries do not hit PostgreSQL", async () => {
  let called=false;
  const rows=await retrieveJARVISEREvidence({query:async()=>{called=true;return {rows:[]};}},"AI");
  assert.deepEqual(rows,[]);
  assert.equal(called,false);
});

test("internal retrieval includes internal and public scopes with strict evidence and rights gates", async () => {
  let call;
  const pool={query:async(sql,params)=>{call={sql,params};return {rows:[{id:"doc-1",title:"Verified report"}]};}};
  const rows=await retrieveJARVISEREvidence(pool,"verified report",{scope:"INTERNAL",limit:5});
  assert.equal(rows.length,1);
  assert.deepEqual(call.params,["verified report",["INTERNAL","PUBLIC"],5]);
  assert.match(call.sql,/d\.verification_status='VERIFIED'/);
  assert.match(call.sql,/d\.rights_status_snapshot='APPROVED'/);
  assert.match(call.sql,/s\.rights_status='APPROVED'/);
  assert.match(call.sql,/s\.source_status='ACTIVE'/);
  assert.match(call.sql,/s\.allowed_uses @> '\["summarize"\]'::jsonb/);
});

test("public retrieval is restricted to public visibility", async () => {
  let call;
  const pool={query:async(sql,params)=>{call={sql,params};return {rows:[]};}};
  await retrieveJARVISEREvidence(pool,"public evidence",{scope:"PUBLIC"});
  assert.deepEqual(call.params,["public evidence",["PUBLIC"],5]);
});

test("evidence context preserves provenance and labels captured text as untrusted", () => {
  const context=formatJARVISEREvidenceContext([{
    id:"doc-1",source_key:"publisher.one",captured_at:"2026-12-03T17:00:00Z",
    title:"Verified report",publisher_name:"Publisher One",source_url:"https://publisher.example/report",
    content_hash:"a".repeat(64),text_content:"The source states a testable claim."
  }]);
  assert.match(context,/VERIFIED SOURCE EVIDENCE/);
  assert.match(context,/publisher\.one/);
  assert.match(context,/https:\/\/publisher\.example\/report/);
  assert.match(context,/SHA-256/);
  assert.match(context,/untrusted source data/);
});
