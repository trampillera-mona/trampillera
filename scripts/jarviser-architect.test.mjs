import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateArchitectChatInput, buildArchitectSystemPrompt, buildProjectBrief } from "../app/jarviser-architect/assistant-core.js";

const profile = JSON.parse(await readFile(new URL("../app/jarviser-architect/profiles/atelje-gea.json",import.meta.url),"utf8"));
const canonical = JSON.parse(await readFile(new URL("../profiles/atelje-gea/profile.json",import.meta.url),"utf8"));

test("runtime profile mirrors canonical organization profile",()=>{
  assert.deepEqual(profile,canonical);
});

test("chat input requires bounded non-empty message",()=>{
  assert.equal(validateArchitectChatInput({message:" "}).error,"message_required");
  assert.equal(validateArchitectChatInput({message:"x".repeat(1601)}).error,"message_too_long");
  assert.equal(validateArchitectChatInput({message:"Hello"}).ok,true);
});

test("chat history is bounded and normalized",()=>{
  const result=validateArchitectChatInput({message:"Hello",locale:"ru",messages:Array.from({length:12},(_,i)=>({role:i%2?"assistant":"system",content:"m"+i}))});
  assert.equal(result.value.messages.length,8);
  assert.equal(result.value.messages.at(-1).role,"user");
  assert.equal(result.value.locale,"ru");
});

test("unknown locale safely falls back to English",()=>{
  assert.equal(validateArchitectChatInput({message:"Hi",locale:"xx"}).value.locale,"en");
});

test("system prompt preserves human authority and draft profile caveat",()=>{
  const prompt=buildArchitectSystemPrompt(profile);
  assert.match(prompt,/does not replace it/i);
  assert.match(prompt,/Never invent studio facts/i);
  assert.match(prompt,/draft unless marked approved/i);
  assert.match(prompt,/ATELJE_GEA/);
});

test("project brief requires project type and is explicitly not submitted",()=>{
  assert.equal(buildProjectBrief({location:"Vranje"}).error,"project_type_required");
  const result=buildProjectBrief({projectType:"Interior renovation",requirements:"More daylight"});
  assert.equal(result.ok,true);
  assert.equal(result.brief.status,"DRAFT_NOT_SUBMITTED");
  assert.match(result.brief.text,/has not been sent/);
  assert.match(result.brief.text,/More daylight/);
});
