import test from "node:test";
import assert from "node:assert/strict";
import { resolveAIProviderPool, buildAIRequestBody } from "../app/ai-provider.js";
import { requestAIWithFallback } from "../app/jarviser-router.js";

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

test("strict preferred AI Horde model selects only the exact online Gemma model", async () => {
  const calls = [];
  const gemma = "koboldcpp/debug-Gemma-4-E2B-it-ARA-Abliterated.i1";
  const result = await requestAIWithFallback({
    providers:[{
      provider:"aihorde-anonymous",
      endpoint:"https://oai.aihorde.net/v1/chat/completions",
      modelsEndpoint:"https://oai.aihorde.net/v1/models",
      apiKey:"0000000000",
      model:"online-worker-pool",
      protocol:"chat_completions",
      preferredModel:gemma
    }],
    message:"Identify your model and answer: Gemma pilot check.",
    systemPrompt:"Return a short test response.",
    fetchImpl:async (url,options={}) => {
      calls.push({url,options});
      if (url.endsWith("/models")) return {ok:true,json:async()=>({data:[
        {id:"worker/other-model",x_horde:{workers:8}},
        {id:gemma,x_horde:{workers:1}}
      ]})};
      return {ok:true,json:async()=>({model:gemma,choices:[{message:{content:"Gemma route response"}}]})};
    }
  });
  assert.equal(result.ok,true);
  assert.equal(result.model,gemma);
  assert.deepEqual(JSON.parse(calls.at(-1).options.body).models,[gemma]);
});

test("strict preferred AI Horde model fails closed when Gemma has no online worker", async () => {
  let generationCalled=false;
  const gemma = "koboldcpp/debug-Gemma-4-E2B-it-ARA-Abliterated.i1";
  const result = await requestAIWithFallback({
    providers:[{
      provider:"aihorde-anonymous",
      endpoint:"https://oai.aihorde.net/v1/chat/completions",
      modelsEndpoint:"https://oai.aihorde.net/v1/models",
      apiKey:"0000000000",
      model:"online-worker-pool",
      protocol:"chat_completions",
      preferredModel:gemma
    }],
    message:"test",
    systemPrompt:"test",
    fetchImpl:async url => {
      if (url.endsWith("/models")) return {ok:true,json:async()=>({data:[{id:"worker/other-model",x_horde:{workers:5}}]})};
      generationCalled=true;
      return {ok:true,json:async()=>({choices:[{message:{content:"must not run"}}]})};
    }
  });
  assert.equal(result.ok,false);
  assert.equal(generationCalled,false);
  assert.equal(result.attempts[0].error,"preferred_model_unavailable");
});
