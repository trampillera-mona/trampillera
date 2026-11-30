import { randomUUID } from "node:crypto";
const ALLOWED_SCENARIOS = new Set(["approved", "declined", "pending", "cancel", "refund"]);

export class CommerceLab {
  constructor({ now = () => new Date(), id = () => randomUUID() } = {}) {
    this.now = now;
    this.id = id;
    this.orders = new Map();
    this.events = [];
  }

  record(order, type, details = {}) {
    const event = {
      id: this.id(),
      orderId: order.id,
      type,
      status: order.status,
      at: this.now().toISOString(),
      details
    };
    this.events.unshift(event);
    return event;
  }

  createOrder() {
    const order = {
      id: this.id(),
      items: [{ sku: "TRP-DIGITAL-001", name: "TRAMPILLERA digital test item", quantity: 1, unitAmount: 1000 }],
      amount: 1000,
      currency: "SATS",
      status: "CREATED",
      paymentMethod: null,
      createdAt: this.now().toISOString(),
      updatedAt: this.now().toISOString()
    };
    this.orders.set(order.id, order);
    this.record(order, "ORDER_CREATED", { amount: order.amount, currency: order.currency });
    return this.getOrder(order.id);
  }

  getOrder(id) {
    const order = this.orders.get(id);
    return order ? structuredClone(order) : null;
  }

  initialize(id) {
    const order = this.requireOrder(id);
    if (order.status !== "CREATED") throw new Error("INVALID_ORDER_STATE");
    order.status = "CHECKOUT_INITIALIZED";
    order.updatedAt = this.now().toISOString();
    this.record(order, "CHECKOUT_INITIALIZED");
    return this.getOrder(id);
  }

  selectMethod(id, method = "MOCK_CARD") {
    const order = this.requireOrder(id);
    if (order.status !== "CHECKOUT_INITIALIZED") throw new Error("INVALID_ORDER_STATE");
    order.paymentMethod = method;
    order.updatedAt = this.now().toISOString();
    this.record(order, "PAYMENT_METHOD_SELECTED", { method });
    return this.getOrder(id);
  }

  submit(id) {
    const order = this.requireOrder(id);
    if (order.status !== "CHECKOUT_INITIALIZED" || !order.paymentMethod) throw new Error("PAYMENT_METHOD_REQUIRED");
    order.status = "PAYMENT_SUBMITTED";
    order.updatedAt = this.now().toISOString();
    this.record(order, "PAYMENT_SUBMITTED");
    return this.getOrder(id);
  }

  runScenario(id, scenario) {
    if (!ALLOWED_SCENARIOS.has(scenario)) throw new Error("UNKNOWN_SCENARIO");
    const order = this.requireOrder(id);
    if (scenario === "refund") {
      if (order.status !== "COMPLETED") throw new Error("REFUND_REQUIRES_COMPLETED_ORDER");
      order.status = "REFUNDED";
      this.record(order, "REFUND_COMPLETED", { simulated: true });
    } else if (scenario === "cancel") {
      if (!["CREATED", "CHECKOUT_INITIALIZED", "PAYMENT_SUBMITTED", "PENDING"].includes(order.status)) {
        throw new Error("CANNOT_CANCEL_ORDER");
      }
      order.status = "CANCELLED";
      this.record(order, "ORDER_CANCELLED", { simulated: true });
    } else {
      if (order.status !== "PAYMENT_SUBMITTED" && !(order.status === "PENDING" && ["approved", "declined"].includes(scenario))) throw new Error("PAYMENT_NOT_SUBMITTED");
      const transitions = {
        approved: ["COMPLETED", "PAYMENT_APPROVED"],
        declined: ["FAILED", "PAYMENT_DECLINED"],
        pending: ["PENDING", "PAYMENT_PENDING"]
      };
      const [status, event] = transitions[scenario];
      order.status = status;
      this.record(order, event, { simulated: true });
    }
    order.updatedAt = this.now().toISOString();
    return this.getOrder(id);
  }

  requireOrder(id) {
    const order = this.orders.get(id);
    if (!order) throw new Error("ORDER_NOT_FOUND");
    return order;
  }

  snapshot() {
    const orders = [...this.orders.values()].map((order) => structuredClone(order));
    return {
      mode: "SIMULATION_ONLY",
      orders,
      events: this.events.map((event) => structuredClone(event)),
      metrics: {
        orders: orders.length,
        completed: orders.filter((order) => order.status === "COMPLETED").length,
        failed: orders.filter((order) => order.status === "FAILED").length,
        pending: orders.filter((order) => order.status === "PENDING").length,
        cancelled: orders.filter((order) => order.status === "CANCELLED").length,
        refunded: orders.filter((order) => order.status === "REFUNDED").length
      }
    };
  }

  reset() {
    const removed = this.orders.size;
    this.orders.clear();
    this.events = [];
    return { removed };
  }
}
