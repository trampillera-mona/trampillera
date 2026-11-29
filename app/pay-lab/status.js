const TERMINAL = new Set(["SIMULATED", "PAID", "EXPIRED"]);

export function nextOrderStatus(current, evidence) {
  if (current !== "AWAITING_PAYMENT") throw new Error("ORDER_ALREADY_TERMINAL");
  if (evidence === "simulation") return "SIMULATED";
  if (evidence === "wallet-settled") return "PAID";
  throw new Error("UNSUPPORTED_SETTLEMENT_EVIDENCE");
}

export function isTerminalOrderStatus(status) {
  return TERMINAL.has(status);
}
