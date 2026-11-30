import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pg from "pg";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { openReceiveExpress } from "@openreceive/express";
import { paymentsSchemaSql } from "@openreceive/http";
import { nextOrderStatus } from "./status.js";
import { CommerceLab } from "./engine.js";
import { MemoryPaymentRepository, PaymentCore, PostgresPaymentRepository } from "./payment-core.js";

const { Pool } = pg;
const PORT = Number(process.env.PORT || 3000);
const MODE = process.env.PAY_LAB_MODE || "disabled";
const DATABASE_URL = process.env.DATABASE_URL;
const SCHEMA = process.env.PAY_LAB_SCHEMA || "trampillera_pay_lab";
const AMOUNT_SATS = Number(process.env.PAY_LAB_AMOUNT_SATS || 1000);
const LAB_ACCESS_KEY = process.env.PAY_LAB_ACCESS_KEY || "";

if (!["testkit", "live"].includes(MODE)) throw new Error("PAY_LAB_MODE must be explicitly set to testkit or live.");
if (MODE === "live" && !DATABASE_URL) throw new Error("Live mode requires a dedicated DATABASE_URL.");
if (!/^[a-z][a-z0-9_]{2,62}$/.test(SCHEMA)) throw new Error("PAY_LAB_SCHEMA is invalid.");
if (!Number.isSafeInteger(AMOUNT_SATS) || AMOUNT_SATS < 1 || AMOUNT_SATS > 100000) {
  throw new Error("PAY_LAB_AMOUNT_SATS must be an integer from 1 to 100000.");
}
if (LAB_ACCESS_KEY.length < 24) {
  throw new Error("All Pay Lab modes require PAY_LAB_ACCESS_KEY with at least 24 characters.");
}
if (MODE === "live" && !process.env.NWC_URI) throw new Error("Live mode requires a receive-only NWC_URI.");

const testOrders = new Map();
let pool = null;

if (MODE === "live") {
  const pgSsl = process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined;
  const bootstrapPool = new Pool({ connectionString: DATABASE_URL, ssl: pgSsl, max: 1 });
  await bootstrapPool.query('CREATE SCHEMA IF NOT EXISTS "' + SCHEMA + '"');
  await bootstrapPool.end();

  pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: pgSsl,
    options: "-c search_path=" + SCHEMA,
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
  });
  pool.on("error", (error) => {
    console.error(JSON.stringify({ level: "error", event: "pay_lab_postgres_error", message: error.message }));
  });

  await pool.query(
    "CREATE TABLE IF NOT EXISTS pay_lab_orders (" +
    "id TEXT PRIMARY KEY, product_key TEXT NOT NULL, " +
    "amount_sats INTEGER NOT NULL CHECK (amount_sats BETWEEN 1 AND 100000), " +
    "status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT' CHECK (status IN ('AWAITING_PAYMENT','SIMULATED','PAID','EXPIRED')), " +
    "created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), " +
    "expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '24 hours', paid_at TIMESTAMPTZ)"
  );
  await pool.query(paymentsSchemaSql("postgres"));
}

const paymentRepository = MODE === "live"
  ? new PostgresPaymentRepository(pool, SCHEMA)
  : new MemoryPaymentRepository();
if (MODE === "live") await paymentRepository.ensureSchema();
const paymentCore = new PaymentCore({ repository: paymentRepository });

async function createOrder(id, productKey = "trampillera-test-item", amountSats = AMOUNT_SATS) {
  if (MODE === "testkit") {
    const now = Date.now();
    testOrders.set(id, {
      id,
      product_key: productKey,
      amount_sats: amountSats,
      status: "AWAITING_PAYMENT",
      created_at: new Date(now),
      expires_at: new Date(now + 24 * 60 * 60 * 1000)
    });
    return;
  }
  await pool.query(
    "INSERT INTO pay_lab_orders(id,product_key,amount_sats) VALUES($1,$2,$3)",
    [id, productKey, amountSats]
  );
}

async function findOrder(reference) {
  if (MODE === "testkit") {
    const order = testOrders.get(reference);
    return order && order.expires_at.getTime() > Date.now() ? order : null;
  }
  const result = await pool.query(
    "SELECT id,product_key,amount_sats,status,expires_at FROM pay_lab_orders WHERE id=$1 AND expires_at>NOW()",
    [reference]
  );
  return result.rows[0] || null;
}

async function simulateOrder(reference) {
  const order = await findOrder(reference);
  if (!order) return "NOT_FOUND";
  if (order.status !== "AWAITING_PAYMENT") return "TERMINAL";
  const next = nextOrderStatus(order.status, "simulation");
  order.status = next;
  return "SIMULATED";
}

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      fontSrc: ["'self'", "data:"],
      connectSrc: ["'self'", "https:", "wss:"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"]
    }
  }
}));
app.use(express.urlencoded({ extended: false, limit: "16kb" }));
app.use(express.json({ limit: "16kb" }));

app.use((req, res, next) => {
  if (req.path === "/healthz") return next();
  const header = String(req.headers.authorization || "");
  const encoded = header.startsWith("Basic ") ? header.slice(6) : "";
  let credentials = "";
  try { credentials = Buffer.from(encoded, "base64").toString("utf8"); } catch {}
  const separator = credentials.indexOf(":");
  const username = separator >= 0 ? credentials.slice(0, separator) : "";
  const password = separator >= 0 ? credentials.slice(separator + 1) : "";
  if (username === "lab" && safeSecretMatch(password, LAB_ACCESS_KEY)) return next();
  res.set("WWW-Authenticate", 'Basic realm="TRAMPILLERA PAY LAB", charset="UTF-8"');
  return res.status(401).type("text").send("Private Pay Lab access required.");
});

const html = (body) => '<!doctype html><html lang="en"><head>' +
  '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<meta name="robots" content="noindex,nofollow,noarchive"><title>TRAMPILLERA PAY LAB</title>' +
  '<style>:root{color-scheme:dark;font-family:Inter,system-ui,sans-serif;background:#080d16;color:#e5edf7}' +
  '*{box-sizing:border-box}body{margin:0;padding:24px;min-height:100vh;background:radial-gradient(ellipse at 50% 0%,#14243a,#080d16 62%)}' +
  'main{width:min(760px,100%);margin:5vh auto;padding:clamp(22px,4vw,38px);border:1px solid #29435d;border-radius:14px;background:#0b1421;box-shadow:0 24px 80px #0008}' +
  '.kicker{font:11px ui-monospace,monospace;letter-spacing:.2em;color:#76d7e8}h1{font-size:clamp(25px,5vw,38px);margin:12px 0;color:#d8e9ff}' +
  'p{line-height:1.65;color:#aabbd0}.status{padding:12px 14px;border:1px solid #34506a;border-radius:8px;background:#101f30;margin:18px 0;font:12px ui-monospace,monospace}' +
  'form{display:grid;gap:12px;margin:18px 0}input{width:100%;padding:13px;border:1px solid #38536d;border-radius:7px;background:#07101b;color:#e5edf7}' +
  'button{padding:13px 16px;border:1px solid #57c9dc;border-radius:7px;background:#123044;color:#dffaff;font-weight:700;cursor:pointer}' +
  'button:hover{background:#19415a}.muted{font-size:12px;color:#8296ac}.pay-card{margin-top:22px}a{color:#83dcec}' +
  'openreceive-checkout{display:block;width:100%;margin-top:18px}</style></head><body><main>' +
  '<div class="kicker">TRAMPILLERA · INDEPENDENT COMMERCE EXPERIMENT</div>' + body + '</main></body></html>';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));

function safeSecretMatch(candidate, expected) {
  const left = Buffer.from(String(candidate || ""));
  const right = Buffer.from(String(expected || ""));
  return left.length === right.length && left.length > 0 && crypto.timingSafeEqual(left, right);
}

app.get("/healthz", async (_req, res) => {
  if (MODE === "testkit") return res.json({ ok: true });
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
});

app.get("/api/payments/orders/:id", async (req, res, next) => {
  try {
    const order = await paymentCore.getOrder(req.params.id);
    if (!order) return res.status(404).json({ error: "Payment order not found." });
    const events = await paymentCore.getEvents(order.id);
    res.json({ order, events, mode: MODE === "testkit" ? "TESTKIT" : "LIVE" });
  } catch (error) { next(error); }
});

app.get("/api/payments/events", async (_req, res, next) => {
  try { res.json({ events: await paymentCore.getEvents() }); }
  catch (error) { next(error); }
});

app.get("/vendor/openreceive-checkout.js", (_req, res, next) => {
  try {
    res.type("javascript").sendFile(fileURLToPath(import.meta.resolve("@openreceive/elements/standalone/openreceive-checkout.js")));
  } catch (error) { next(error); }
});
app.get("/vendor/openreceive-checkout.css", (_req, res, next) => {
  try {
    res.type("css").sendFile(fileURLToPath(import.meta.resolve("@openreceive/elements/standalone/openreceive-checkout.css")));
  } catch (error) { next(error); }
});

app.get("/", (_req, res) => {
  const modeText = MODE === "testkit"
    ? "TESTKIT MODE · no real wallet · no real funds · volatile in-memory orders"
    : "LIVE MODE · real Lightning invoice · real payment";
  res.type("html").send(html(
    "<h1>PAY LAB</h1>" +
    "<p>Isolated checkout test bench. This experiment does not alter the public TRAMPILLERA portal or its existing payment flows.</p>" +
    '<div class="status">' + modeText + "</div>" +
    "<p>Product: TRAMPILLERA digital test item. Fixed amount: <strong>" + AMOUNT_SATS.toLocaleString("en-US") + " sats</strong>.</p>" +
    '<form method="post" action="/orders">' +
    '<button type="submit">Create payment test order</button></form>' +
    (MODE === "testkit" ? '<p><a href="/studio">Open Commerce Control Desk →</a></p>' : '') +
    '<p class="muted">Orders expire after 24 hours. Testkit orders are temporary and are cleared when the service restarts.</p>'
  ));
});

app.post("/orders", rateLimit({ windowMs: 60_000, limit: 8, standardHeaders: "draft-8", legacyHeaders: false }), async (req, res, next) => {
  try {
    const paymentOrder = await paymentCore.createOrder({
      productKey: "trampillera-test-item",
      amountSats: AMOUNT_SATS
    });
    await createOrder(paymentOrder.id, paymentOrder.productKey, paymentOrder.amountSats);
    res.redirect(303, "/checkout/" + paymentOrder.id);
  } catch (error) { next(error); }
});

app.get("/checkout/:reference", async (req, res, next) => {
  try {
    const reference = String(req.params.reference || "");
    const order = await findOrder(reference);
    if (!order) return res.status(404).type("text").send("Pay Lab order not found or expired.");
    const testControls = MODE === "testkit" && order.status === "AWAITING_PAYMENT"
      ? '<form method="post" action="/__testkit/settle">' +
        '<input type="hidden" name="reference" value="' + escapeHtml(reference) + '">' +
        '<button type="submit">Run simulation (not a payment)</button></form>' +
        '<p class="muted">SIMULATION ONLY. This does not create an invoice, contact a wallet, or prove receipt of funds.</p>'
      : "";
    res.type("html").send(html(
      "<h1>Checkout</h1>" +
      '<div class="status">ORDER ' + escapeHtml(reference) + " · " + escapeHtml(order.status) + "</div>" +
      "<p>TRAMPILLERA digital test item · <strong>" + Number(order.amount_sats).toLocaleString("en-US") + " sats</strong></p>" +
      (MODE === "live" ? '<link rel="stylesheet" href="/vendor/openreceive-checkout.css"><script type="module" src="/vendor/openreceive-checkout.js"></script><section class="pay-card"><openreceive-checkout reference="' + escapeHtml(reference) + '" prefix="/openreceive" theme="dark"></openreceive-checkout></section>' : '<p class="status">TESTKIT · NO INVOICE CREATED · NO WALLET CONNECTED</p>') +
      testControls +
      '<p class="muted"><a href="/">Return to Pay Lab</a></p>'
    ));
  } catch (error) { next(error); }
});

if (MODE === "testkit") {
  app.post("/__testkit/settle", rateLimit({ windowMs: 60_000, limit: 8, standardHeaders: "draft-8", legacyHeaders: false }), async (req, res, next) => {
    try {
      const reference = String(req.body?.reference || "");
      const result = await simulateOrder(reference);
      if (result === "NOT_FOUND") return res.status(404).type("text").send("Test order not found or expired.");
      if (result === "TERMINAL") return res.status(409).type("text").send("Order is already terminal.");
      await paymentCore.simulate(reference);
      res.redirect(303, "/checkout/" + encodeURIComponent(reference));
    } catch (error) { next(error); }
  });
}

const commerceLab = new CommerceLab();
const studioFile = fileURLToPath(new URL("./studio.html", import.meta.url));
const studioScriptFile = fileURLToPath(new URL("./studio.js", import.meta.url));
const labWriteLimit = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false });
const requireTestkit = (_req, res, next) => MODE === "testkit"
  ? next()
  : res.status(404).json({ error: "Commerce Studio is available only in testkit mode." });

app.get("/studio", requireTestkit, (_req, res) => res.sendFile(studioFile));
app.get("/studio.js", requireTestkit, (_req, res) => res.type("javascript").sendFile(studioScriptFile));
app.get("/api/lab/state", requireTestkit, (_req, res) => res.json(commerceLab.snapshot()));
app.post("/api/lab/orders", requireTestkit, labWriteLimit, (_req, res) => {
  res.status(201).json({ order: commerceLab.createOrder() });
});
app.post("/api/lab/orders/:id/initialize", requireTestkit, labWriteLimit, (req, res, next) => {
  try { res.json({ order: commerceLab.initialize(req.params.id) }); } catch (error) { next(error); }
});
app.post("/api/lab/orders/:id/submit", requireTestkit, labWriteLimit, (req, res, next) => {
  try {
    commerceLab.selectMethod(req.params.id, "MOCK_CARD");
    res.json({ order: commerceLab.submit(req.params.id) });
  } catch (error) { next(error); }
});
app.post("/api/lab/orders/:id/scenario", requireTestkit, labWriteLimit, (req, res, next) => {
  try { res.json({ order: commerceLab.runScenario(req.params.id, String(req.body?.scenario || "")) }); }
  catch (error) { next(error); }
});
app.post("/api/lab/reset", requireTestkit, labWriteLimit, (_req, res) => res.json(commerceLab.reset()));

const openreceive = MODE === "live" ? openReceiveExpress({
  wallet: { nwc: process.env.NWC_URI },
  storage: {
    db: pool,
    onPaid: async ({ reference, paymentHash, paidAt, query }) => {
      // Both writes share OpenReceive's settlement transaction. The provider
      // callback is the only runtime path that can promote a live order to PAID.
      await query(
        "UPDATE pay_lab_orders SET status='PAID',paid_at=to_timestamp($1) WHERE id=$2 AND status='AWAITING_PAYMENT' RETURNING id",
        [paidAt, reference]
      );
      const ledgerRows = await query(
        `WITH changed AS (
          UPDATE "${SCHEMA}".payment_core_orders
          SET state='PAID',paid_at=to_timestamp($1),updated_at=to_timestamp($1)
          WHERE id=$2 AND state IN ('CREATED','INVOICE_PENDING','AWAITING_PAYMENT','PAYMENT_UNKNOWN')
          RETURNING id,amount_sats,asset
        )
        INSERT INTO "${SCHEMA}".payment_core_events
          (order_id,event_type,state,provider_event_id,occurred_at,details)
        SELECT id,'PROVIDER_SETTLEMENT_VERIFIED','PAID',$3,to_timestamp($1),
          jsonb_build_object('amountSats',amount_sats,'asset',asset,'verification','openreceive-settlement')
        FROM changed
        ON CONFLICT(provider_event_id) DO NOTHING
        RETURNING order_id`,
        [paidAt, reference, paymentHash]
      );
      if (!ledgerRows.length) throw new Error("PAYMENT_CORE_SETTLEMENT_NOT_RECORDED");
    }
  },
  amountFor: async (reference) => {
    const result = await pool.query(
      "SELECT amount_sats FROM pay_lab_orders WHERE id=$1 AND status='AWAITING_PAYMENT' AND expires_at>NOW()",
      [reference]
    );
    if (!result.rowCount) return null;
    return { sats: Number(result.rows[0].amount_sats), description: "TRAMPILLERA digital test item" };
  },
  authorize: async ({ resource }) => {
    if (!resource?.reference) return false;
    const result = await pool.query(
      "SELECT 1 FROM pay_lab_orders WHERE id=$1 AND expires_at>NOW()",
      [resource.reference]
    );
    return result.rowCount === 1;
  },
  rateLimiting: true,
  prefix: "/openreceive"
}) : null;

if (openreceive) app.use(openreceive);
app.use((_req, res) => res.status(404).json({ error: "Pay Lab route not found." }));
app.use((error, _req, res, _next) => {
  console.error(JSON.stringify({ level: "error", event: "pay_lab_request_failed", message: error.message }));
  res.status(500).json({ error: "Pay Lab request failed." });
});

const server = app.listen(PORT, "0.0.0.0", () => {
  console.log("TRAMPILLERA PAY LAB listening on " + PORT + " in " + MODE + " mode");
});

async function shutdown(signal) {
  console.log(signal + ": stopping Pay Lab");
  server.close(async () => {
    if (pool) await pool.end();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
