"use client";

/**
 * DPDP consent banner shown at the point of data collection. Requires an
 * explicit affirmative action (no pre-ticked boxes). Stores the accepted
 * version client-side and records it server-side (best-effort).
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { getStrings, type Locale } from "@/lib/i18n";
import { CONSENT_ITEMS, CONSENT_VERSION } from "@/lib/consent";

const KEY = "scamcheck_consent_version";

export default function ConsentBanner({ locale }: { locale: Locale }) {
  const d = getStrings(locale).dpdp;
  const [show, setShow] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    // Decide visibility from prior consent (external store = localStorage).
    let shouldShow = true;
    try {
      shouldShow = localStorage.getItem(KEY) !== CONSENT_VERSION;
    } catch {
      shouldShow = true;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShow(shouldShow);
  }, []);

  if (!show) return null;

  function accept() {
    try {
      localStorage.setItem(KEY, CONSENT_VERSION);
    } catch {
      /* ignore storage errors */
    }
    void fetch("/api/privacy/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locale, items: CONSENT_ITEMS.map((i) => i.id) }),
    }).catch(() => {});
    setShow(false);
  }

  return (
    <div
      role="dialog"
      aria-label={d.consentTitle}
      className="fixed inset-x-0 bottom-0 z-50 border-t border-gray-300 bg-white p-4 shadow-[0_-4px_16px_rgba(0,0,0,0.08)]"
    >
      <div className="mx-auto max-w-2xl">
        <h2 className="font-bold text-gray-900">{d.consentTitle}</h2>
        <p className="mt-1 text-sm text-gray-700">{d.consentIntro}</p>
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="mt-1 text-xs text-gray-600 underline"
          aria-expanded={expanded}
        >
          {d.consentMore}
        </button>
        {expanded && (
          <ul className="mt-2 space-y-1 text-xs text-gray-600">
            {CONSENT_ITEMS.map((it) => (
              <li key={it.id}>
                <span className="font-semibold">{it.purpose[locale]}</span> — {it.data[locale]}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={accept}
            className="min-h-11 rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700"
          >
            {d.consentAccept}
          </button>
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
          >
            {d.privacyTitle}
          </Link>
        </div>
      </div>
    </div>
  );
}
