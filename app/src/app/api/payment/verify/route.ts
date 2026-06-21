/**
 * Verify a Razorpay Checkout payment and grant entitlement.
 *
 * SECURITY: entitlement is granted ONLY after the signature verifies AND the
 * order row belongs to the signed-in user. Idempotent (a re-posted success on an
 * already-paid order is a no-op).
 */
import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { payments } from "@/db/schema";
import { getCurrentUserId, grantEntitlement } from "@/lib/entitlements";
import { verifyPaymentSignature } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

interface VerifyBody {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

export async function POST(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "Sign in first." }, { status: 401 });

  let body: VerifyBody;
  try {
    body = (await req.json()) as VerifyBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const orderId = body.razorpay_order_id ?? "";
  const paymentId = body.razorpay_payment_id ?? "";
  const signature = body.razorpay_signature ?? "";
  if (!orderId || !paymentId || !signature) {
    return Response.json({ error: "Missing payment fields." }, { status: 400 });
  }

  if (!verifyPaymentSignature({ orderId, paymentId, signature })) {
    return Response.json({ error: "Payment signature verification failed." }, { status: 400 });
  }

  // The order must exist and belong to this user.
  const rows = await db
    .select()
    .from(payments)
    .where(and(eq(payments.razorpayOrderId, orderId), eq(payments.userId, userId)))
    .limit(1);
  const payment = rows[0];
  if (!payment) return Response.json({ error: "Order not found." }, { status: 404 });

  if (payment.status === "paid") {
    return Response.json({ ok: true, alreadyProcessed: true });
  }

  await db
    .update(payments)
    .set({ status: "paid", razorpayPaymentId: paymentId, updatedAt: new Date() })
    .where(eq(payments.id, payment.id));

  await grantEntitlement(userId, payment.product);

  return Response.json({ ok: true });
}
