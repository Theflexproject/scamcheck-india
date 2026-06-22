"use client";

/**
 * "Report a scam" + dispute flow.
 *
 * Lets a user report a scammer identifier (number / UPI / link) or, if they own
 * an entry, dispute it. Posts to /api/report and /api/dispute. The UI never
 * shows counts or any public "X is a scammer" claim — it only acknowledges.
 */
import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { getStrings } from "@/lib/i18n";

type IdType = "number" | "upi" | "url";
type Status = "idle" | "sending" | "done" | "already" | "error" | "rate_limited" | "disputed";

export default function ReportForm({ locale }: { locale: Locale }) {
  const r = getStrings(locale).report;
  const [type, setType] = useState<IdType>("number");
  const [value, setValue] = useState("");
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState(""); // honeypot — humans leave empty
  const [disputeMode, setDisputeMode] = useState(false);
  const [status, setStatus] = useState<Status>("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    setStatus("sending");
    try {
      if (disputeMode) {
        const res = await fetch("/api/dispute", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, identifier: value.trim(), reason: note.trim() || "disputed", website }),
        });
        setStatus(res.ok ? "disputed" : "error");
      } else {
        const res = await fetch("/api/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, identifier: value.trim(), note: note.trim() || undefined, website }),
        });
        const data = (await res.json()) as { ok?: boolean; alreadyReported?: boolean };
        if (res.status === 429) setStatus("rate_limited");
        else if (res.ok && data.ok) setStatus(data.alreadyReported ? "already" : "done");
        else setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  }

  const message =
    status === "done"
      ? r.thanks
      : status === "already"
        ? r.alreadyReported
        : status === "disputed"
          ? r.disputeThanks
          : status === "rate_limited"
            ? r.rateLimited
            : status === "error"
              ? r.error
              : null;

  const done = status === "done" || status === "already" || status === "disputed";

  const typeBtn = (id: IdType, label: string) => (
    <button
      type="button"
      key={id}
      aria-pressed={type === id}
      onClick={() => setType(id)}
      className={`min-h-10 rounded-lg border px-3 py-2 text-sm font-medium ${
        type === id ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-800"
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className="mt-10 rounded-xl border border-gray-200 bg-gray-50 p-4" aria-labelledby="report-heading">
      <h2 id="report-heading" className="text-lg font-bold text-gray-900">
        {r.heading}
      </h2>
      <p className="mt-1 text-sm text-gray-600">{r.intro}</p>

      <form onSubmit={submit} className="mt-4 space-y-3">
        {/* Honeypot: hidden from users; bots fill it and get silently dropped. */}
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
        <div>
          <span className="text-sm font-medium text-gray-800">{r.typeLabel}</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {typeBtn("number", r.typeNumber)}
            {typeBtn("upi", r.typeUpi)}
            {typeBtn("url", r.typeUrl)}
          </div>
        </div>

        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={r.valuePlaceholder}
          aria-label={r.valuePlaceholder}
          className="w-full rounded-lg border border-gray-300 p-3 text-base outline-none focus:border-gray-900"
        />

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder={disputeMode ? r.disputeReasonPlaceholder : r.notePlaceholder}
          aria-label={disputeMode ? r.disputeReasonPlaceholder : r.notePlaceholder}
          className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-gray-900"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={status === "sending" || !value.trim() || (disputeMode && !note.trim())}
            className="min-h-11 rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
          >
            {status === "sending" ? r.submitting : disputeMode ? r.disputeSubmit : r.submit}
          </button>
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <input
              type="checkbox"
              checked={disputeMode}
              onChange={(e) => {
                setDisputeMode(e.target.checked);
                setStatus("idle");
              }}
            />
            {r.disputeToggle}
          </label>
        </div>
      </form>

      {message && (
        <p
          role="status"
          className={`mt-3 text-sm font-medium ${done ? "text-green-800" : "text-red-800"}`}
        >
          {message}
        </p>
      )}

      <p className="mt-3 text-xs text-gray-400">{r.noShamingNote}</p>
    </section>
  );
}
