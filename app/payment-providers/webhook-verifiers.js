import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Provider webhook contracts are deliberately implemented independently.
 * Only BTCPay's shared-secret HMAC contract is enabled in this phase.
 * LNbits and OpenNode remain unavailable until their exact deployed webhook
 * authentication contracts are configured and covered by provider fixtures.
 */
export function verifyBTCPayWebhook(rawBody, headers = {}, { env = process.env } = {}) {
  const secret = typeof env.BTCPAY_WEBHOOK_SECRET === "string" ? env.BTCPAY_WEBHOOK_SECRET : "";
  if (!secret) return false;

  const supplied = String(headers["btcpay-sig"] || headers["BTCPay-Sig"] || "").trim();
  if (!/^[a-f0-9]{64}$/i.test(supplied)) return false;

  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const received = Buffer.from(supplied, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export function createProviderWebhookVerifiers({ env = process.env } = {}) {
  return Object.freeze({
    btcpay: (rawBody, headers) => verifyBTCPayWebhook(rawBody, headers, { env })
  });
}
