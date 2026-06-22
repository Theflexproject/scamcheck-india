"use client";

import { useState } from "react";
import Link from "next/link";
import { getStrings, type Locale } from "@/lib/i18n";
import { CONSENT_ITEMS, GRIEVANCE_OFFICER } from "@/lib/consent";

export default function PrivacyPage() {
  const [locale, setLocale] = useState<Locale>("en");
  const d = getStrings(locale).dpdp;

  const rights =
    locale === "hi"
      ? [
          "अपने डेटा तक पहुँच (देखना)",
          "अपने डेटा का सुधार",
          "अपने खाते/डेटा का मिटाया जाना",
          "शिकायत निवारण",
        ]
      : ["Access (view your data)", "Correction of your data", "Erasure of your account/data", "Grievance redressal"];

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

      <h1 className="mt-4 text-2xl font-bold text-gray-900">{d.privacyTitle}</h1>
      <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs font-semibold text-amber-900">
        ⚠ {d.privacyLawyerNote}
      </p>

      <h2 className="mt-6 text-lg font-semibold text-gray-900">{d.whatWeCollect}</h2>
      <ul className="mt-2 space-y-3">
        {CONSENT_ITEMS.map((it) => (
          <li key={it.id} className="rounded-lg border border-gray-200 p-3 text-sm">
            <p className="font-medium text-gray-900">{it.purpose[locale]}</p>
            <p className="mt-1 text-gray-600">{it.data[locale]}</p>
          </li>
        ))}
      </ul>

      <h2 className="mt-6 text-lg font-semibold text-gray-900">{d.yourRights}</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-800">
        {rights.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-gray-600">{d.dpbiNote}</p>

      <h2 className="mt-6 text-lg font-semibold text-gray-900">{d.grievanceTitle}</h2>
      <p className="mt-1 text-sm text-gray-700">
        {d.officerLabel}: {GRIEVANCE_OFFICER.name} ·{" "}
        <a href={`mailto:${GRIEVANCE_OFFICER.email}`} className="underline">
          {GRIEVANCE_OFFICER.email}
        </a>
      </p>
      <p className="mt-1 text-sm text-gray-600">
        {d.responseWindow} {GRIEVANCE_OFFICER.responseWindowDays} days ·{" "}
        <Link href="/grievance" className="underline">
          {d.grievanceTitle}
        </Link>
      </p>
    </main>
  );
}
