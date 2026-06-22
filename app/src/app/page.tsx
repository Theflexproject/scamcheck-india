"use client";

import { useState } from "react";
import type { Verdict } from "@/lib/types";
import { type Locale, getStrings } from "@/lib/i18n";
import ResultView, { type CheckResultData } from "@/components/ResultView";
import ReportForm from "@/components/ReportForm";
import AccountPanel from "@/components/AccountPanel";
import ConsentBanner from "@/components/ConsentBanner";
import Link from "next/link";

interface CheckResponse extends CheckResultData {
  verdict: Verdict;
  error?: string;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function Home() {
  const [locale, setLocale] = useState<Locale>("en");
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CheckResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const t = getStrings(locale);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      let payload: Record<string, unknown>;
      if (file) {
        payload = { type: "screenshot", imageBase64: await fileToDataUrl(file) };
      } else {
        const value = text.trim();
        if (!value) {
          setError(t.emptyError);
          setLoading(false);
          return;
        }
        const isLink = /^https?:\/\/\S+$/i.test(value);
        payload = isLink ? { type: "link", url: value } : { type: "text", text: value };
      }

      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as CheckResponse;
      if (!res.ok || data.error) {
        setError(data.error ?? `Request failed (${res.status}).`);
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:py-10">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t.appTitle}</h1>
          <p className="mt-1 text-sm text-gray-600">{t.tagline}</p>
        </div>
        <button
          type="button"
          onClick={() => setLocale(locale === "en" ? "hi" : "en")}
          className="min-h-10 shrink-0 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-800 hover:border-gray-500"
          aria-label={`Switch language to ${t.switchTo}`}
        >
          {t.switchTo}
        </button>
      </header>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          disabled={!!file}
          placeholder={t.inputPlaceholder}
          aria-label={t.inputPlaceholder}
          className="w-full rounded-lg border border-gray-300 p-3 text-base outline-none focus:border-gray-900 disabled:bg-gray-100"
        />

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="min-h-11 cursor-pointer rounded-lg border border-gray-300 px-3 py-2.5 hover:bg-gray-50">
            {file ? t.changeScreenshot : t.uploadScreenshot}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
          {file && (
            <span className="text-gray-600">
              {file.name}{" "}
              <button type="button" className="underline" onClick={() => setFile(null)}>
                {t.remove}
              </button>
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="min-h-12 w-full rounded-lg bg-gray-900 px-5 py-3 text-base font-semibold text-white hover:bg-gray-700 disabled:opacity-50 sm:w-auto"
        >
          {loading ? t.checking : t.checkIt}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {result && <ResultView result={result} locale={locale} />}

      <AccountPanel locale={locale} />
      <ReportForm locale={locale} />

      <footer className="mt-10 border-t border-gray-200 pt-4 text-xs text-gray-500">
        <Link href="/privacy" className="underline hover:text-gray-700">
          {t.dpdp.privacyTitle}
        </Link>
        {" · "}
        <Link href="/grievance" className="underline hover:text-gray-700">
          {t.dpdp.grievanceTitle}
        </Link>
      </footer>

      <ConsentBanner locale={locale} />
    </main>
  );
}
