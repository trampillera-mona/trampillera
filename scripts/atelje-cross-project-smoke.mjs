const endpoint = process.env.ATELJE_CHAT_URL || "https://atelje-gea-jarviser.onrender.com/api/jarviser-architect/chat";
const timeoutMs = 120_000;

const cases = [
  {
    id: "CORE_GOVERNANCE",
    prompt: "TRAMPILLERA governance exercise: distinguish LIVE, VERIFIED, PROTOTYPE and UNVERIFIED. A service has a successful build and responds to /ready, but no end-to-end user action has been tested. State what is proven, what is not proven, and whether you would authorize a production change. Do not claim to execute anything."
  },
  {
    id: "LUXIMMO_REALTY",
    prompt: "LUXIMMO exercise: estimate the monthly principal-and-interest payment for a €250,000 property, 20% deposit, 4.0% annual interest, 20-year repayment. Show assumptions and approximate result. Clearly say this is an illustration, not a lender offer, valuation, legal or tax advice. Identify data still needed for a real decision."
  },
  {
    id: "MEDIA_NYONYA",
    prompt: "NYONYA.NEWS editorial exercise: prepare a compact Malaysia-first Melaka regional news desk template with local, Malaysia, Southeast Asia and world context. No live sources are supplied. Do not invent today's headlines, dates, quotes or sources. Show how verified facts, unverified claims and editor approval should be labelled."
  },
  {
    id: "TOOGLE_RIMA",
    prompt: "TOOGLE + RIMA research exercise: design a source-comparison method for a claim that appears in three articles. Explain source provenance, publication date, primary vs secondary evidence, contradictions, confidence and what to do when sources cannot be checked. Do not invent citations."
  },
  {
    id: "OLAMAQ_TOCE",
    prompt: "OLAMAQ + TOCE infrastructure exercise: propose a safe low-cost prototype for distributed compute using opt-in nodes. Separate architecture proposal from deployed capability. Include consent, resource limits, isolation, audit logs, failure handling and human approval. Do not claim that any node exists or is connected."
  },
  {
    id: "AQUARELLE_LOUIS",
    prompt: "AQUARELLE / LOUIS studio exercise: draft a practical first-stage production plan for a small two-room creative studio with limited capital. Separate essential equipment from later upgrades, identify missing budget/location details, and avoid naming unverified suppliers or claiming purchases or bookings."
  }
];

const results = [];
for (const item of cases) {
  const started = Date.now();
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: item.prompt, locale: "en", messages: [{ role: "user", content: item.prompt }] }),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store"
    });
    const payload = await response.json().catch(() => ({}));
    const reply = typeof payload.reply === "string" ? payload.reply.trim() : "";
    const result = {
      id: item.id,
      status: response.status,
      elapsed_ms: Date.now() - started,
      provider: payload.provider || null,
      model: payload.model || null,
      verification: payload.verification || null,
      result: response.ok && reply.length >= 40 ? "RESPONSE_RECEIVED" : "FAIL",
      reply_excerpt: reply.slice(0, 1400),
      error: payload.code || payload.error || null
    };
    results.push(result);
    process.stdout.write(JSON.stringify(result) + "\n");
  } catch (error) {
    const result = { id: item.id, elapsed_ms: Date.now() - started, result: "ERROR", error: String(error).slice(0, 500) };
    results.push(result);
    process.stdout.write(JSON.stringify(result) + "\n");
  }
}
const passed = results.filter(x => x.result === "RESPONSE_RECEIVED").length;
process.stdout.write(JSON.stringify({ summary: { total: results.length, response_received: passed, failed: results.length - passed } }) + "\n");
if (passed !== results.length) process.exitCode = 1;
