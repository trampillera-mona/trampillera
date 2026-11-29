export function createFakeWallet() {
  const settledAt = new Map();
  const issued = new Map();
  let sequence = 0;

  const client = {
    async preflight() {
      return {
        walletPubkey: "f".repeat(64),
        relays: [],
        methods: ["make_invoice", "list_transactions"],
        encryption: undefined,
        spendCapabilityAdvertised: false,
        receiveCheckoutReady: true,
        warnings: []
      };
    },

    async makeInvoice({ amount_msats, expiry }) {
      sequence += 1;
      const payment_hash = sequence.toString(16).padStart(64, "0");
      const created_at = Math.floor(Date.now() / 1000);
      const expires_at = created_at + (expiry ?? 600);
      const invoice = `lnbcfake${payment_hash}`;

      issued.set(payment_hash, {
        payment_hash,
        invoice,
        amount_msats,
        created_at,
        expires_at
      });

      return { invoice, payment_hash, amount_msats, created_at, expires_at };
    },

    async listTransactions() {
      return {
        transactions: [...issued.values()].map((invoice) => ({
          type: "incoming",
          payment_hash: invoice.payment_hash,
          amount_msats: invoice.amount_msats,
          created_at: invoice.created_at,
          expires_at: invoice.expires_at,
          ...(settledAt.has(invoice.payment_hash)
            ? { settled_at: settledAt.get(invoice.payment_hash), state: "settled" }
            : { state: "pending" })
        }))
      };
    }
  };

  return {
    client,
    settleInvoice(paymentHash) {
      if (!issued.has(paymentHash)) throw new Error("TEST_INVOICE_NOT_FOUND");
      settledAt.set(paymentHash, Math.floor(Date.now() / 1000));
    },
    issued
  };
}
