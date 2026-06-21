/**
 * Razorpay helpers — order creation + signature verification (over fetch, no SDK).
 *
 * SECURITY: a user is NEVER marked paid without verifying the payment signature
 * server-side (`verifyPaymentSignature`) or a verified webhook
 * (`verifyWebhookSignature`). The signature math is pure + unit-tested.
 *
 * TEST keys (rzp_test_*) work for Orders + Checkout in test mode. Going live
 * needs LIVE, KYC-activated keys + a configured webhook secret (see markers).
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export type PaymentProduct = "deep_check" | "monthly_pass";

/** Catalogue: amounts in paise (₹). Adjust pricing here. */
export const PRODUCTS: Record<PaymentProduct, { amount: number; label: string }> = {
  deep_check: { amount: 4900, label: "Deep check (one-time)" }, // ₹49
  monthly_pass: { amount: 19900, label: "Monthly pass" }, // ₹199
};

/** Days a monthly pass is valid. */
export const MONTHLY_PASS_DAYS = 30;

interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
}

/** Create a Razorpay order. Returns null on misconfig/error (caller degrades). */
export async function createRazorpayOrder(opts: {
  amount: number;
  notes: Record<string, string>;
}): Promise<RazorpayOrder | null> {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Basic ${auth}` },
    body: JSON.stringify({
      amount: opts.amount,
      currency: "INR",
      notes: opts.notes,
    }),
  });
  if (!res.ok) {
    console.error("[razorpay] order create failed:", res.status, (await res.text()).slice(0, 300));
    return null;
  }
  return (await res.json()) as RazorpayOrder;
}

/** The signature Razorpay sends back for a successful Checkout payment. */
export function expectedPaymentSignature(orderId: string, paymentId: string, secret: string): string {
  return createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
}

function safeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

/** Verify the Checkout handler signature. Returns false if keys are missing. */
export function verifyPaymentSignature(p: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) return false;
  return safeEqualHex(expectedPaymentSignature(p.orderId, p.paymentId, secret), p.signature);
}

/** Verify a webhook payload against X-Razorpay-Signature. */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  // LIVE: set RAZORPAY_WEBHOOK_SECRET to the secret configured in the Razorpay dashboard.
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}
