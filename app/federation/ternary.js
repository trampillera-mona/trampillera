export const TRIT = Object.freeze({ NEGATIVE: -1, UNKNOWN: 0, POSITIVE: 1 });

export function normalizeTrit(value) {
  if (value === -1 || value === 0 || value === 1) return value;
  throw new TypeError("TRIT_MUST_BE_NEGATIVE_UNKNOWN_OR_POSITIVE");
}

// Strong Kleene three-valued logic: -1=false, 0=unknown, +1=true.
export const tritNot = value => {
  const trit = normalizeTrit(value);
  return trit === TRIT.UNKNOWN ? TRIT.UNKNOWN : -trit;
};
export const tritAnd = (left, right) => Math.min(normalizeTrit(left), normalizeTrit(right));
export const tritOr = (left, right) => Math.max(normalizeTrit(left), normalizeTrit(right));

export function resolveApproval(signals) {
  if (!Array.isArray(signals) || signals.length === 0) {
    return { state: TRIT.UNKNOWN, status: "PENDING", reason: "NO_APPROVAL_SIGNALS" };
  }
  const values = signals.map(normalizeTrit);
  if (values.includes(TRIT.NEGATIVE)) {
    return { state: TRIT.NEGATIVE, status: "REJECTED", reason: "NEGATIVE_VETO" };
  }
  if (values.every(value => value === TRIT.POSITIVE)) {
    return { state: TRIT.POSITIVE, status: "APPROVED", reason: "UNANIMOUS_POSITIVE" };
  }
  return { state: TRIT.UNKNOWN, status: "PENDING", reason: "UNKNOWN_OR_MISSING_APPROVAL" };
}
