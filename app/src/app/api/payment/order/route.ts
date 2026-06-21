/**
 * Create a Razorpay order for a deep check or monthly pass. Auth required; the
 * amount is taken from the server-side PRODUCTS catalogue (never the client).
 */
import { db } from "@/db/client";
import { payments } from "@/db/schema";
import { getCurrentUserId } from "@/lib/entitlements";
import { createRazorpayOrder, PRODUCTS, type PaymentProduct } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) return Response.json({ error: "Sign in to make a payment." }, { status: 401 });

  let body: { product?: string };
  try {
    body = (await req.json()) as { product?: string };
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const product = body.product as PaymentProduct;
  if (product !== "deep_check" && product !== "monthly_pass") {
    return Response.json({ error: "Unknown product." }, { status: 400 });
  }
  const { amount } = PRODUCTS[product];

  const order = await createRazorpayOrder({ amount, notes: { userId, product } });
  if (!order) {
    return Response.json({ error: "Payment provider unavailable." }, { status: 502 });
  }

  await db.insert(payments).values({
    userId,
    razorpayOrderId: order.id,
    product,
    amount,
    status: "created",
  });

  return Response.json({
    orderId: order.id,
    amount,
    currency: "INR",
    product,
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  });
}
