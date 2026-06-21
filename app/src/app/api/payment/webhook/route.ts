/**
 * Razorpay webhook — the robust server-to-server confirmation path.
 *
 * Verifies X-Razorpay-Signature against the raw body, then grants entitlement on
 * a captured payment (idempotent). Always returns 200 quickly so Razorpay does
 * not retry on our processing hiccups.
 *
 * LIVE: configure the webhook in the Razorpay dashboard and set
 * RAZORPAY_WEBHOOK_SECRET. Without it, verification fails closed (no grants).
 */
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { payments } from "@/db/schema";
import { grantEntitlement } from "@/lib/entitlements";
import { verifyWebhookSignature } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";

  if (!verifyWebhookSignature(raw, signature)) {
    return Response.json({ error: "Invalid signature." }, { status: 400 });
  }

  try {
    const event = JSON.parse(raw) as {
      event?: string;
      payload?: { payment?: { entity?: { order_id?: string; id?: string } } };
    };

    if (event.event === "payment.captured" || event.event === "order.paid") {
      const orderId = event.payload?.payment?.entity?.order_id;
      const paymentId = event.payload?.payment?.entity?.id;
      if (orderId) {
        const rows = await db
          .select()
          .from(payments)
          .where(eq(payments.razorpayOrderId, orderId))
          .limit(1);
        const payment = rows[0];
        if (payment && payment.status !== "paid") {
          await db
            .update(payments)
            .set({ status: "paid", razorpayPaymentId: paymentId ?? null, updatedAt: new Date() })
            .where(eq(payments.id, payment.id));
          await grantEntitlement(payment.userId, payment.product);
        }
      }
    }
  } catch (e) {
    console.error("[razorpay webhook] processing error:", e);
    // Still ack to avoid retries; the verify endpoint is the fallback.
  }

  return Response.json({ ok: true });
}
