import test from "node:test";
import assert from "node:assert/strict";
import { resolveAIProviderPool, buildAIRequestBody } from "../app/ai-provider.js";
import { requestAIWithFallback } from "../app/jarviser-router.js";
import { resolveArchitectProviderPool } from "../app/jarviser-architect/provider-config.js";

test("JARVISER defaults to an anonymous multi-provider pool", () => {
  const providers = resolveAIProviderPool({});
  assert.deepEqual(providers.map(item => item.provider), ["ovh-anonymous","aihorde-anonymous"]);
  assert.equal(providers[0].apiKey, undefined);
  assert.equal(providers[0].model, "qwen@latest?input_cost<0.5");
  assert.equal(providers[1].apiKey, "0000000000");
});

test("configured Qwen is preferred before anonymous fallbacks", () => {
  const providers = resolveAIProviderPool({
    AI_PROVIDER:"qwen",
    QWEN_API_KEY:"test-secret",
    QWEN_API_URL:"https://ws-123.eu-central-1.maas.aliyuncs.com/compatible-mode/v1/chat/completions"
  });
  assert.deepEqual(providers.map(item => item.provider), ["qwen","ovh-anonymous","aihorde-anonymous"]);
});

test("AI Horde request uses its dynamically discovered model list", () => {
  const body = buildAIRequestBody({
    provider:"aihorde-anonymous",
    protocol:"chat_completions",
    models:["model-a","model-b"]
  },"hello");
  assert.deepEqual(body.models,["model-a","model-b"]);
  assert.equal(body.model,undefined);
});

test("JARVISER falls through from OVH to an available AI Horde worker", async () => {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    calls.push({url,options});
    if (url.includes("ovh")) return {ok:false,status:429};
    if (url.endsWith("/models")) return {
      ok:true,
      json:async()=>({data:[
        {id:"worker/model-a",x_horde:{workers:2}},
        {id:"worker/model-b",x_horde:{workers:0}}
      ]})
    };
    return {
      ok:true,
      json:async()=>({model:"worker/model-a",choices:[{message:{content:"Horde response"}}],usage:{prompt_tokens:5,completion_tokens:7}})
    };
  };
  const result = await requestAIWithFallback({
    providers:resolveAIProviderPool({}),
    message:"hello",
    systemPrompt:"system",
    fetchImpl
  });
  assert.equal(result.ok,true);
  assert.equal(result.provider,"aihorde-anonymous");
  assert.equal(result.model,"worker/model-a");
  assert.equal(result.reply,"Horde response");
  assert.equal(result.attempts[0].status,429);
  const request = calls.at(-1);
  const payload = JSON.parse(request.options.body);
  assert.deepEqual(payload.models,["worker/model-a"]);
  assert.equal(payload.messages[0].role,"system");
  assert.equal(payload.max_tokens,1800);
  assert.equal(payload.messages[1].content,"hello");
});

test("JARVISER reports failure instead of fabricating a response", async () => {
  const result = await requestAIWithFallback({
    providers:[{provider:"ovh-anonymous",endpoint:"https://example.invalid/chat",model:"test",protocol:"chat_completions"}],
    message:"hello",
    systemPrompt:"system",
    fetchImpl:async()=>({ok:false,status:503})
  });
  assert.equal(result.ok,false);
  assert.equal(result.attempts[0].status,503);
  assert.equal(result.reply,undefined);
});

test("JARVISER forwards bounded multi-turn context to the selected model", async () => {
  let sent;
  const result = await requestAIWithFallback({
    providers:[{provider:"test-provider",endpoint:"https://example.test/chat",model:"test-model",protocol:"chat_completions"}],
    message:"What was the first subject?",
    messages:[
      {role:"user",content:"Remember this: Polar Settlement."},
      {role:"assistant",content:"I will keep that in this session."},
      {role:"user",content:"What was the first subject?"}
    ],
    systemPrompt:"system",
    fetchImpl:async (_url,options) => {
      sent=JSON.parse(options.body);
      return {ok:true,json:async()=>({choices:[{message:{content:"Polar Settlement."}}]})};
    }
  });
  assert.equal(result.ok,true);
  assert.deepEqual(sent.messages.map(item=>item.role),["system","user","assistant","user"]);
  assert.match(sent.messages[1].content,/Polar Settlement/);
});

test("Atelje strict profile selects only the configured RPBizkit Gemma model", () => {
  const providers = resolveArchitectProviderPool("atelje-gea", {
    JARVISER_ATELJE_GEMMA_STRICT:"true",
    JARVISER_ATELJE_GEMMA_MODEL:"koboldcpp/RPBizkit-Gemma4-v2-26B-A4B",
    QWEN_API_KEY:"must-not-be-used",
    QWEN_API_URL:"https://ws-123.eu-central-1.maas.aliyuncs.com/compatible-mode/v1/chat/completions"
  });
  assert.equal(providers.length,1);
  assert.equal(providers[0].provider,"aihorde-anonymous");
  assert.equal(providers[0].preferredModel,"koboldcpp/RPBizkit-Gemma4-v2-26B-A4B");
  assert.equal(providers[0].strictModel,true);
});

test("Atelje strict profile fails closed when the exact model is not configured", () => {
  assert.deepEqual(resolveArchitectProviderPool("atelje-gea", {JARVISER_ATELJE_GEMMA_STRICT:"true"}), []);
});

test("strict AI Horde selection finds the exact model even after the first five catalog entries", async () => {
  const target = "koboldcpp/RPBizkit-Gemma4-v2-26B-A4B";
  const catalog = Array.from({length:6},(_,i)=>({id:`other/model-${i+1}`,x_horde:{workers:1}}));
  catalog.push({id:target,x_horde:{workers:1}});
  let sentModels;
  const result = await requestAIWithFallback({
    providers:resolveArchitectProviderPool("atelje-gea", {
      JARVISER_ATELJE_GEMMA_STRICT:"true",
      JARVISER_ATELJE_GEMMA_MODEL:target
    }),
    message:"Return exactly: ATELJE_RPBIZKIT_OK",
    systemPrompt:"Identity test only.",
    fetchImpl:async (url,options={}) => url.endsWith("/models")
      ? {ok:true,json:async()=>({data:catalog})}
      : (sentModels=JSON.parse(options.body).models,{ok:true,json:async()=>({model:target,choices:[{message:{content:"ATELJE_RPBIZKIT_OK"}}]})})
  });
  assert.equal(result.ok,true);
  assert.equal(result.model,target);
  assert.equal(result.modelIdentityMatched,true);
  assert.deepEqual(sentModels,[target]);
});

test("strict AI Horde mode rejects a different or missing returned model identity", async () => {
  const target = "koboldcpp/RPBizkit-Gemma4-v2-26B-A4B";
  for (const returnedModel of ["different/model",undefined]) {
    const result = await requestAIWithFallback({
      providers:resolveArchitectProviderPool("atelje-gea", {
        JARVISER_ATELJE_GEMMA_STRICT:"true",
        JARVISER_ATELJE_GEMMA_MODEL:target
      }),
      message:"identity check",
      systemPrompt:"Identity test only.",
      fetchImpl:async url => url.endsWith("/models")
        ? {ok:true,json:async()=>({data:[{id:target,x_horde:{workers:1}}]})}
        : {ok:true,json:async()=>({model:returnedModel,choices:[{message:{content:"must be rejected"}}]})}
    });
    assert.equal(result.ok,false);
    assert.equal(result.attempts[0].error,"model_identity_mismatch");
  }
});
