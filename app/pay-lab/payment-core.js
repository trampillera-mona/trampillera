import { randomUUID } from "node:crypto";

export const PAYMENT_STATES = Object.freeze([
  "CREATED", "INVOICE_PENDING", "AWAITING_PAYMENT", "PAYMENT_UNKNOWN",
  "PAID", "SIMULATED", "EXPIRED", "CANCELLED"
]);

const TRANSITIONS = Object.freeze({
  CREATED: new Set(["INVOICE_PENDING", "CANCELLED", "SIMULATED", "EXPIRED"]),
  INVOICE_PENDING: new Set(["AWAITING_PAYMENT", "PAYMENT_UNKNOWN", "EXPIRED", "CANCELLED"]),
  AWAITING_PAYMENT: new Set(["PAYMENT_UNKNOWN", "PAID", "EXPIRED", "CANCELLED"]),
  PAYMENT_UNKNOWN: new Set(["PAID", "EXPIRED", "CANCELLED"])
});

function assertAmount(amountSats) {
  if (!Number.isSafeInteger(amountSats) || amountSats < 1 || amountSats > 100000) {
    throw new Error("INVALID_AMOUNT_SATS");
  }
}

function safeText(value, name, max = 160) {
  const text = String(value ?? "").trim();
  if (!text || text.length > max) throw new Error("INVALID_" + name.toUpperCase());
  return text;
}

export class MemoryPaymentRepository {
  constructor() {
    this.orders = new Map();
    this.events = [];
    this.providerEvents = new Map();
  }

  async create(order) {
    if (this.orders.has(order.id)) throw new Error("ORDER_ALREADY_EXISTS");
    this.orders.set(order.id, structuredClone(order));
    this.events.unshift({ id: randomUUID(), orderId: order.id, type: "ORDER_CREATED", state: order.state, at: order.createdAt, details: {} });
    return structuredClone(order);
  }

  async get(id) {
    const order = this.orders.get(id);
    return order ? structuredClone(order) : null;
  }

  async transition(id, nextState, event) {
    const order = this.orders.get(id);
    if (!order) throw new Error("ORDER_NOT_FOUND");
    if (event.providerEventId && this.providerEvents.has(event.providerEventId)) {
      if (this.providerEvents.get(event.providerEventId) !== id) throw new Error("PROVIDER_EVENT_REPLAY_MISMATCH");
      return { order: structuredClone(order), duplicate: true };
    }
    if (!TRANSITIONS[order.state]?.has(nextState)) throw new Error("INVALID_PAYMENT_TRANSITION");
    if (event.providerEventId) this.providerEvents.set(event.providerEventId, id);
    order.state = nextState;
    order.updatedAt = event.at;
    if (nextState === "PAID") order.paidAt = event.at;
    if (nextState === "AWAITING_PAYMENT" && event.invoiceId) order.invoiceId = event.invoiceId;
    this.events.unshift({
      id: randomUUID(), orderId: id, type: event.type, state: nextState,
      at: event.at, providerEventId: event.providerEventId || null,
      details: structuredClone(event.details || {})
    });
    return { order: structuredClone(order), duplicate: false };
  }

  async listEvents(orderId) {
    return this.events.filter((event) => !orderId || event.orderId === orderId).map((event) => structuredClone(event));
  }
}

export class PostgresPaymentRepository {
  constructor(pool, schema = "trampillera_pay_lab") {
    if (!/^[a-z][a-z0-9_]{2,62}$/.test(schema)) throw new Error("INVALID_PAYMENT_SCHEMA");
    this.pool = pool;
    this.schema = schema;
  }

  async ensureSchema() {
    const s = this.schema;
    await this.pool.query(`CREATE TABLE IF NOT EXISTS ${s}.payment_core_orders (
      id TEXT PRIMARY KEY,
      product_key TEXT NOT NULL,
      amount_sats INTEGER NOT NULL CHECK (amount_sats BETWEEN 1 AND 100000),
      asset TEXT NOT NULL CHECK (asset = 'BTC'),
      state TEXT NOT NULL CHECK (state IN ('CREATED','INVOICE_PENDING','AWAITING_PAYMENT','PAYMENT_UNKNOWN','PAID','SIMULATED','EXPIRED','CANCELLED')),
      invoice_id TEXT,
      created_at TIMESTAMPTZ NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      paid_at TIMESTAMPTZ
    )`);
    await this.pool.query(`CREATE TABLE IF NOT EXISTS ${s}.payment_core_events (
      id BIGSERIAL PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES ${s}.payment_core_orders(id),
      event_type TEXT NOT NULL,
      state TEXT NOT NULL,
      provider_event_id TEXT UNIQUE,
      occurred_at TIMESTAMPTZ NOT NULL,
      details JSONB NOT NULL DEFAULT '{}'::jsonb
    )`);
    await this.pool.query(`CREATE INDEX IF NOT EXISTS payment_core_events_order_idx ON ${s}.payment_core_events(order_id, occurred_at DESC)`);
  }

  async create(order) {
    const s = this.schema;
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        `INSERT INTO ${s}.payment_core_orders(id,product_key,amount_sats,asset,state,created_at,updated_at,expires_at)
         VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
        [order.id, order.productKey, order.amountSats, order.asset, order.state, order.createdAt, order.updatedAt, order.expiresAt]
      );
      await client.query(
        `INSERT INTO ${s}.payment_core_events(order_id,event_type,state,occurred_at,details)
         VALUES($1,'ORDER_CREATED',$2,$3,'{}'::jsonb)`,
        [order.id, order.state, order.createdAt]
      );
      await client.query("COMMIT");
      return order;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async get(id) {
    const s = this.schema;
    const result = await this.pool.query(
      `SELECT id,product_key AS "productKey",amount_sats AS "amountSats",asset,state,
              invoice_id AS "invoiceId",created_at AS "createdAt",updated_at AS "updatedAt",
              expires_at AS "expiresAt",paid_at AS "paidAt"
       FROM ${s}.payment_core_orders WHERE id=$1`, [id]
    );
    return result.rows[0] || null;
  }

  async transition(id, nextState, event) {
    const s = this.schema;
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      if (event.providerEventId) {
        const seen = await client.query(
          `SELECT order_id FROM ${s}.payment_core_events WHERE provider_event_id=$1`,
          [event.providerEventId]
        );
        if (seen.rowCount && seen.rows[0].order_id !== id) throw new Error("PROVIDER_EVENT_REPLAY_MISMATCH");
        if (seen.rowCount) {
          const existing = await client.query(
            `SELECT id,product_key AS "productKey",amount_sats AS "amountSats",asset,state,
                    invoice_id AS "invoiceId",created_at AS "createdAt",updated_at AS "updatedAt",
                    expires_at AS "expiresAt",paid_at AS "paidAt"
             FROM ${s}.payment_core_orders WHERE id=$1`, [id]
          );
          await client.query("COMMIT");
          return { order: existing.rows[0] || null, duplicate: true };
        }
      }
      const locked = await client.query(
        `SELECT state FROM ${s}.payment_core_orders WHERE id=$1 FOR UPDATE`, [id]
      );
      if (!locked.rowCount) throw new Error("ORDER_NOT_FOUND");
      if (!TRANSITIONS[locked.rows[0].state]?.has(nextState)) throw new Error("INVALID_PAYMENT_TRANSITION");
      await client.query(
        `UPDATE ${s}.payment_core_orders
         SET state=$2,updated_at=$3,invoice_id=COALESCE($4,invoice_id),
             paid_at=CASE WHEN $2='PAID' THEN $3 ELSE paid_at END
         WHERE id=$1`,
        [id, nextState, event.at, event.invoiceId || null]
      );
      await client.query(
        `INSERT INTO ${s}.payment_core_events(order_id,event_type,state,provider_event_id,occurred_at,details)
         VALUES($1,$2,$3,$4,$5,$6::jsonb)`,
        [id, event.type, nextState, event.providerEventId || null, event.at, JSON.stringify(event.details || {})]
      );
      await client.query("COMMIT");
      return { order: await this.get(id), duplicate: false };
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async listEvents(orderId) {
    const s = this.schema;
    const result = await this.pool.query(
      `SELECT id,order_id AS "orderId",event_type AS type,state,provider_event_id AS "providerEventId",
              occurred_at AS at,details FROM ${s}.payment_core_events
       WHERE ($1::text IS NULL OR order_id=$1) ORDER BY occurred_at DESC,id DESC LIMIT 200`,
      [orderId || null]
    );
    return result.rows;
  }
}

export class PaymentCore {
  constructor({ repository, now = () => new Date(), id = () => randomUUID() }) {
    if (!repository) throw new Error("PAYMENT_REPOSITORY_REQUIRED");
    this.repository = repository;
    this.now = now;
    this.id = id;
  }

  async createOrder({ productKey, amountSats, expiresInSeconds = 900 }) {
    productKey = safeText(productKey, "product_key", 80);
    assertAmount(amountSats);
    if (!Number.isSafeInteger(expiresInSeconds) || expiresInSeconds < 60 || expiresInSeconds > 86400) {
      throw new Error("INVALID_EXPIRY");
    }
    const createdAt = this.now().toISOString();
    const order = {
      id: this.id(), productKey, amountSats, asset: "BTC", state: "CREATED",
      createdAt, updatedAt: createdAt,
      expiresAt: new Date(this.now().getTime() + expiresInSeconds * 1000).toISOString(),
      paidAt: null, invoiceId: null
    };
    return this.repository.create(order);
  }

  async markInvoicePending(id) {
    return this.#transition(id, "INVOICE_PENDING", "INVOICE_REQUESTED", {});
  }

  async markAwaitingPayment(id, invoiceId) {
    invoiceId = safeText(invoiceId, "invoice_id", 256);
    return this.#transition(id, "AWAITING_PAYMENT", "INVOICE_CREATED", { invoiceId });
  }

  async markUnknown(id, reason = "provider outcome requires reconciliation") {
    return this.#transition(id, "PAYMENT_UNKNOWN", "PAYMENT_OUTCOME_UNKNOWN", { details: { reason: safeText(reason, "reason", 200) } });
  }

  async markExpired(id) {
    return this.#transition(id, "EXPIRED", "ORDER_EXPIRED", {});
  }

  async simulate(id) {
    return this.#transition(id, "SIMULATED", "PAYMENT_SIMULATED", { details: { simulated: true } });
  }

  async recordVerifiedSettlement({ orderId, providerEventId, amountSats, asset = "BTC", settledAt, verified }) {
    if (verified !== true) throw new Error("UNVERIFIED_SETTLEMENT");
    const order = await this.repository.get(orderId);
    if (!order) throw new Error("ORDER_NOT_FOUND");
    assertAmount(amountSats);
    if (amountSats !== Number(order.amountSats)) throw new Error("SETTLEMENT_AMOUNT_MISMATCH");
    if (asset !== order.asset) throw new Error("SETTLEMENT_ASSET_MISMATCH");
    const eventId = safeText(providerEventId, "provider_event_id", 256);
    const at = new Date(settledAt || this.now()).toISOString();
    return this.#transition(orderId, "PAID", "PROVIDER_SETTLEMENT_VERIFIED", {
      providerEventId: eventId, at,
      details: { amountSats, asset, verification: "provider-verified" }
    });
  }

  async getOrder(id) {
    return this.repository.get(safeText(id, "order_id", 128));
  }

  async getEvents(id) {
    const events = await this.repository.listEvents(id ? safeText(id, "order_id", 128) : null);
    return events.map(({ providerEventId, ...event }) => event);
  }

  async #transition(id, nextState, type, extra = {}) {
    id = safeText(id, "order_id", 128);
    const current = await this.repository.get(id);
    if (!current) throw new Error("ORDER_NOT_FOUND");
    const at = extra.at || this.now().toISOString();
    if (new Date(current.expiresAt).getTime() <= new Date(at).getTime() && !["EXPIRED", "PAID"].includes(nextState)) {
      throw new Error("ORDER_EXPIRED");
    }
    if (nextState === "PAID" && !extra.providerEventId) throw new Error("VERIFIED_PROVIDER_EVENT_REQUIRED");
    return this.repository.transition(id, nextState, {
      type, at, invoiceId: extra.invoiceId,
      providerEventId: extra.providerEventId,
      details: extra.details || {}
    });
  }
}
