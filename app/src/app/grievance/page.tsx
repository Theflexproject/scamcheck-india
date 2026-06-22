"use client";

import { useState } from "react";
import Link from "next/link";
import { getStrings, type Locale } from "@/lib/i18n";
import { GRIEVANCE_OFFICER } from "@/lib/consent";

export default function GrievancePage() {
  const [locale, setLocale] = useState<Locale>("en");
  const d = getStrings(locale).dpdp;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [ref, setRef] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    const res = await fetch("/api/privacy/grievance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, message, website }),
    });
    const data = (await res.json()) as { reference?: string; error?: string };
    setSending(false);
    if (res.ok) setRef(data.reference ?? "received");
    else setError(data.error ?? (res.status === 429 ? "Too many requests. Please try later." : "Could not submit."));
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm text-gray-600 underline">
          ← {d.back}
        </Link>
        <button
          type="button"
          onClick={() => setLocale(locale === "en" ? "hi" : "en")}
          className="min-h-10 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium"
        >
          {getStrings(locale).switchTo}
        </button>
      </div>

      <h1 className="mt-4 text-2xl font-bold text-gray-900">{d.grievanceTitle}</h1>
      <p className="mt-2 text-sm text-gray-700">{d.grievanceIntro}</p>
      <p className="mt-2 text-sm text-gray-600">
        {d.officerLabel}: {GRIEVANCE_OFFICER.name} ·{" "}
        <a href={`mailto:${GRIEVANCE_OFFICER.email}`} className="underline">
          {GRIEVANCE_OFFICER.email}
        </a>{" "}
        · {d.responseWindow} {GRIEVANCE_OFFICER.responseWindowDays} days
      </p>

      {ref ? (
        <p role="status" className="mt-6 rounded-lg bg-green-50 p-4 text-sm font-medium text-green-900">
          {d.grievanceThanks} {ref}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-3">
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className="absolute left-[-9999px] h-0 w-0 opacity-0"
          />
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={d.nameLabel}
            aria-label={d.nameLabel}
            className="w-full rounded-lg border border-gray-300 p-3 text-base outline-none focus:border-gray-900"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={d.emailLabel}
            aria-label={d.emailLabel}
            className="w-full rounded-lg border border-gray-300 p-3 text-base outline-none focus:border-gray-900"
          />
          <textarea
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={5}
            placeholder={d.messageLabel}
            aria-label={d.messageLabel}
            className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-gray-900"
          />
          <button
            type="submit"
            disabled={sending}
            className="min-h-12 rounded-lg bg-gray-900 px-5 py-3 text-base font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
          >
            {sending ? "…" : d.grievanceSubmit}
          </button>
          {error && (
            <p role="alert" className="text-sm font-medium text-red-800">
              {error}
            </p>
          )}
        </form>
      )}
    </main>
  );
}
