import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),"knowledge");
const APPROVED_FILES=[
 "00-governance/AI-TRUST-AND-ESCALATION.md",
 "01-glossary/real-estate-glossary.json",
 "02-client-guides/CLIENT-DISCLOSURE.md",
 "03-agency-operations/LISTING-REVIEW-CHECKLIST.md",
 "03-agency-operations/AGENT-CLIENT-QUALIFICATION.md",
 "04-market-methodology/MARKET-DATA-METHODOLOGY.md",
 "05-spatial-methodology/SPATIAL-DATA-RULES.md",
 "06-media-rights/MEDIA-RIGHTS-CHECKLIST.md"
];
const SYNONYMS={
 "недвижим":["property","real","estate"],"объект":["property","listing"],"цен":["price","asking","transaction"],
 "сделк":["transaction","sale"],"аренд":["rent","rental","yield"],"рын":["market","price"],
 "карт":["spatial","geospatial","location"],"координ":["location","geocoding"],"меди":["media","license"],
 "фото":["photo","media","license"],"прав":["rights","license"],"провер":["verification","review"],
 "агент":["agent","agency"],"клиент":["client","consent"],"источник":["source","provenance"]
};
function tokenize(value){
 const tokens=String(value||"").toLowerCase().normalize("NFKC").match(/[\\p{L}\\p{N}]{3,}/gu)||[];
 const expanded=new Set(tokens);
 for(const token of tokens)for(const [prefix,terms] of Object.entries(SYNONYMS))if(token.startsWith(prefix))for(const term of terms)expanded.add(term);
 return expanded;
}
function approved(content,file){
 if(file.endsWith(".json"))return true;
 return /^status:\s*APPROVED\s*$/m.test(content.split("---").slice(0,2).join("\n"));
}
export async function retrieveLuximmoKnowledge(query,{limit=5,maxChars=2400}={}){
 const terms=tokenize(query);const docs=[];
 for(const file of APPROVED_FILES){
  try{
   const content=await readFile(path.join(ROOT,file),"utf8");
   if(!approved(content,file))continue;
   const words=tokenize(content);let score=0;
   for(const term of terms)if(words.has(term))score++;
   if(score>0)docs.push({file,score,content:content.slice(0,maxChars)});
  }catch{}
 }
 docs.sort((a,b)=>b.score-a.score||a.file.localeCompare(b.file));
 return docs.slice(0,Math.max(1,Math.min(8,limit))).map(({file,score,content})=>({file,score,content}));
}
