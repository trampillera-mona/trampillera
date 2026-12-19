import express from "express";
import rateLimit from "express-rate-limit";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolveArchitectProviderPool } from "./provider-config.js";
import { requestAIWithFallback } from "../jarviser-router.js";
import { buildArchitectSystemPrompt, buildProjectBrief, validateArchitectChatInput } from "./assistant-core.js";

export function createArchitectAssistantRouter(profileKey = "atelje-gea") {
  const profileFiles = new Map([
    ["atelje-gea","atelje-gea.json"],
    ["luximmo-realtor","luximmo-realtor.json"]
  ]);
  const profileFile = profileFiles.get(profileKey);
  if (!profileFile) throw new Error("Unknown JARVISER assistant profile.");
  const profileUrl = new URL(`./profiles/${profileFile}`, import.meta.url);
  const profile = JSON.parse(readFileSync(fileURLToPath(profileUrl), "utf8"));
  const router = express.Router();
  const chatLimit = rateLimit({windowMs:10*60_000,limit:6,standardHeaders:"draft-8",legacyHeaders:false});
  const briefLimit = rateLimit({windowMs:10*60_000,limit:10,standardHeaders:"draft-8",legacyHeaders:false});

  router.get("/profile", (_req,res) => {
    res.set("Cache-Control","no-store");
    res.json({
      profileId:profile.profile_id,
      displayName:profile.display_name,
      supportedLocales:profile.supported_locales,
      services:profile.services.map(({service_id,name,description,status})=>({id:service_id,name,description,status})),
      capabilities:profile.capabilities,
      privacy:profile.privacy,
      notice:profile.public_notice || "Profile preview. Public claims require verification; private knowledge is not exposed."
    });
  });

  router.post("/chat",chatLimit,async (req,res) => {
    const validated = validateArchitectChatInput(req.body);
    if (!validated.ok) return res.status(400).json({error:validated.error});
    const {message,locale,messages} = validated.value;
    const localeInstruction = `The visitor selected locale code "${locale}". Reply in that language when you can do so reliably; otherwise clearly use English rather than pretending to be fluent.`;
    try {
      const result = await requestAIWithFallback({
        providers:resolveArchitectProviderPool(profileKey),
        message,
        messages,
        systemPrompt:buildArchitectSystemPrompt(profile)+"\n\n"+localeInstruction
      });
      if (!result.ok) {
        return res.status(502).json({
          error:"The assistant could not obtain a model response. No answer was generated.",
          code:"ARCHITECT_MODEL_UNAVAILABLE",
          attempts:result.attempts.map(({provider,status,error})=>({provider,status:status??null,error:error??null}))
        });
      }
      res.set("Cache-Control","no-store");
      return res.json({
        reply:result.reply,
        profileId:profile.profile_id,
        route:"JARVISER ARCHITECT CORE → MODEL_POOL",
        provider:result.provider,
        model:result.model,
        verification:result.modelIdentityMatched ? "MODEL_IDENTITY_MATCHED_SOURCE_UNVERIFIED" : "UNVERIFIED_MODEL_OUTPUT",
        stored:false
      });
    } catch {
      return res.status(502).json({error:"The assistant request failed. No answer was generated.",code:"ARCHITECT_REQUEST_FAILED"});
    }
  });

  router.post("/brief",briefLimit,(req,res) => {
    const result = buildProjectBrief(req.body, profile.profile_id);
    if (!result.ok) return res.status(400).json({error:result.error});
    res.set("Cache-Control","no-store");
    return res.json(result.brief);
  });

  return router;
}
