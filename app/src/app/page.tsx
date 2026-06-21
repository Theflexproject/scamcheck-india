"use client";

import { useState } from "react";
import type { Verdict } from "@/lib/types";

interface CheckResponse {
  verdict: Verdict;
  reasons: string[];
  disclaimers: string[];
  meta?: { inputType?: string; extractedText?: string; note?: string };
  error?: string;
}

const VERDICT_STYLES: Record<Verdict, { label: string; box: string }> = {
  SAFE: { label: "Safe", box: "border-green-600 bg-green-50 text-green-900" },
  CAUTION: { label: "Caution", box: "border-amber-600 bg-amber-50 text-amber-900" },
  HIGH_RISK: { label: "High Risk", box: "border-red-600 bg-red-50 text-red-900" },
  COULD_NOT_VERIFY: { label: "Could Not Verify", box: "border-gray-500 bg-gray-50 text-gray-800" },
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function Home() {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CheckResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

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
          setError("Paste a message, link, or upload a screenshot first.");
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

  const v = result ? VERDICT_STYLES[result.verdict] : null;

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-bold">ScamCheck India</h1>
      <p className="mt-1 text-sm text-gray-600">
        Paste a suspicious message, link, or upload a screenshot. We&apos;ll flag the warning signs.
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          disabled={!!file}
          placeholder="Paste the message, link, UPI ID, or job offer here…"
          className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-gray-900 disabled:bg-gray-100"
        />

        <div className="flex items-center gap-3 text-sm">
          <label className="cursor-pointer rounded-md border border-gray-300 px-3 py-2 hover:bg-gray-50">
            {file ? "Change screenshot" : "Upload screenshot"}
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
                remove
              </button>
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50"
        >
          {loading ? "Checking…" : "Check it"}
        </button>
      </form>

      {error && (
        <div className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {result && v && (
        <section className="mt-8">
          <div className={`rounded-lg border-2 p-4 ${v.box}`}>
            <div className="text-xs font-semibold uppercase tracking-wide opacity-70">Verdict</div>
            <div className="text-xl font-bold">{v.label}</div>
          </div>

          {result.reasons.length > 0 && (
            <div className="mt-5">
              <h2 className="text-sm font-semibold text-gray-900">Why</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-800">
                {result.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          {result.meta?.extractedText && (
            <div className="mt-5">
              <h2 className="text-sm font-semibold text-gray-900">Text we read from your screenshot</h2>
              <pre className="mt-2 whitespace-pre-wrap rounded-md bg-gray-50 p-3 text-xs text-gray-700">
                {result.meta.extractedText}
              </pre>
            </div>
          )}

          <div className="mt-5 space-y-1 text-xs text-gray-500">
            {result.disclaimers.map((d, i) => (
              <p key={i}>{d}</p>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
