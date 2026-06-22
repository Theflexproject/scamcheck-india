"use client";

/**
 * Account panel: Supabase magic-link sign-in, entitlement summary, and Razorpay
 * checkout for a deep check / monthly pass. Entitlement is always read from the
 * server (/api/me); the client never asserts paid status.
 */
import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { getStrings } from "@/lib/i18n";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import PrivacyControls from "./PrivacyControls";

interface Me {
  signedIn: boolean;
  email?: string;
  tier?: "free" | "paid";
  deepCheckCredits?: number;
  monthlyPassUntil?: string | null;
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  handler: (resp: RazorpaySuccess) => void;
}
interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}
declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

function loadCheckoutScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export default function AccountPanel({ locale }: { locale: Locale }) {
  const a = getStrings(locale).account;
  const supabase = createSupabaseBrowserClient();
  const [me, setMe] = useState<Me | null>(null);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "paying" | "paid" | "error">(
    "idle",
  );

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/me");
      setMe((await res.json()) as Me);
    } catch {
      setMe({ signedIn: false });
    }
  }, []);

  useEffect(() => {
    // Fetch entitlement on mount; setState happens after the await, not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  async function sendMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("sending");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setStatus(error ? "error" : "sent");
  }

  async function signOut() {
    await supabase.auth.signOut();
    await refresh();
  }

  async function buy(product: "deep_check" | "monthly_pass") {
    setStatus("paying");
    try {
      const orderRes = await fetch("/api/payment/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product }),
      });
      const order = (await orderRes.json()) as {
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        error?: string;
      };
      if (!orderRes.ok || !order.orderId || !order.keyId) throw new Error(order.error ?? "order failed");

      const ok = await loadCheckoutScript();
      if (!ok || !window.Razorpay) throw new Error("checkout unavailable");

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount!,
        currency: order.currency ?? "INR",
        order_id: order.orderId,
        name: "ScamCheck India",
        description: product === "monthly_pass" ? a.buyMonthly : a.buyDeepCheck,
        handler: async (resp) => {
          const verifyRes = await fetch("/api/payment/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(resp),
          });
          if (verifyRes.ok) {
            setStatus("paid");
            await refresh();
          } else {
            setStatus("error");
          }
        },
      });
      rzp.open();
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="mt-10 rounded-xl border border-gray-200 p-4" aria-labelledby="account-heading">
      <h2 id="account-heading" className="text-lg font-bold text-gray-900">
        {a.heading}
      </h2>

      {!me?.signedIn ? (
        <div className="mt-2">
          <p className="text-sm text-gray-600">{a.signedOutIntro}</p>
          <form onSubmit={sendMagicLink} className="mt-3 flex flex-wrap gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={a.emailPlaceholder}
              aria-label={a.emailPlaceholder}
              className="min-w-0 flex-1 rounded-lg border border-gray-300 p-3 text-base outline-none focus:border-gray-900"
            />
            <button
              type="submit"
              disabled={status === "sending"}
              className="min-h-12 rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
            >
              {status === "sending" ? a.sending : a.sendLink}
            </button>
          </form>
          {status === "sent" && <p className="mt-2 text-sm font-medium text-green-800">{a.checkEmail}</p>}
        </div>
      ) : (
        <div className="mt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-gray-700">
              {a.signedInAs} <span className="font-medium">{me.email}</span>
            </p>
            <button type="button" onClick={signOut} className="text-sm text-gray-600 underline">
              {a.signOut}
            </button>
          </div>

          <div className="mt-3 rounded-lg bg-gray-50 p-3 text-sm">
            <p className="font-semibold text-gray-900">{me.tier === "paid" ? a.tierPaid : a.tierFree}</p>
            <p className="mt-1 text-gray-600">
              {a.credits}: {me.deepCheckCredits ?? 0}
              {me.monthlyPassUntil && (
                <>
                  {" · "}
                  {a.passUntil} {new Date(me.monthlyPassUntil).toLocaleDateString()}
                </>
              )}
            </p>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => buy("deep_check")}
              disabled={status === "paying"}
              className="min-h-11 rounded-lg border border-gray-900 px-4 py-2 text-sm font-semibold text-gray-900 hover:bg-gray-50 disabled:opacity-50"
            >
              {status === "paying" ? a.processing : a.buyDeepCheck}
            </button>
            <button
              type="button"
              onClick={() => buy("monthly_pass")}
              disabled={status === "paying"}
              className="min-h-11 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
            >
              {a.buyMonthly}
            </button>
          </div>

          {status === "paid" && <p className="mt-2 text-sm font-medium text-green-800">{a.paymentSuccess}</p>}
          {status === "error" && <p className="mt-2 text-sm font-medium text-red-800">{a.paymentFailed}</p>}
          <p className="mt-2 text-xs text-gray-400">{a.testModeNote}</p>

          <PrivacyControls locale={locale} />
        </div>
      )}
    </section>
  );
}
