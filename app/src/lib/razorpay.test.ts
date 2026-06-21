import { describe, it, expect, beforeEach, vi } from "vitest";
import { createHmac } from "node:crypto";
import {
  expectedPaymentSignature,
  verifyPaymentSignature,
  verifyWebhookSignature,
} from "./razorpay";

const SECRET = "rzp_secret_test";

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.stubEnv("RAZORPAY_KEY_SECRET", SECRET);
});

describe("payment signature", () => {
  it("is a deterministic HMAC of order|payment", () => {
    const sig = expectedPaymentSignature("order_X", "pay_Y", SECRET);
    expect(sig).toMatch(/^[a-f0-9]{64}$/);
    expect(expectedPaymentSignature("order_X", "pay_Y", SECRET)).toBe(sig);
  });

  it("accepts a correct signature and rejects a tampered one", () => {
    const good = expectedPaymentSignature("order_X", "pay_Y", SECRET);
    expect(verifyPaymentSignature({ orderId: "order_X", paymentId: "pay_Y", signature: good })).toBe(
      true,
    );
    expect(
      verifyPaymentSignature({ orderId: "order_X", paymentId: "pay_Y", signature: "deadbeef" }),
    ).toBe(false);
    // wrong order id -> different expected sig -> reject
    expect(verifyPaymentSignature({ orderId: "order_Z", paymentId: "pay_Y", signature: good })).toBe(
      false,
    );
  });

  it("fails closed when the secret is missing", () => {
    vi.stubEnv("RAZORPAY_KEY_SECRET", "");
    const good = expectedPaymentSignature("o", "p", SECRET);
    expect(verifyPaymentSignature({ orderId: "o", paymentId: "p", signature: good })).toBe(false);
  });
});

describe("webhook signature", () => {
  it("verifies against the webhook secret; fails closed without it", () => {
    const raw = '{"event":"payment.captured"}';
    vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "whsec");
    // Build a matching signature the same way the verifier does.
    const sig = createHmac("sha256", "whsec").update(raw).digest("hex");
    expect(verifyWebhookSignature(raw, sig)).toBe(true);
    expect(verifyWebhookSignature(raw, "bad")).toBe(false);

    vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "");
    expect(verifyWebhookSignature(raw, sig)).toBe(false);
  });
});
