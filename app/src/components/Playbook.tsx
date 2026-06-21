"use client";

/**
 * "What to do now" Response Playbook.
 *
 * Branches on whether the user has already paid. Renders steps strictly from the
 * maintained content register (src/playbook/register.ts) — each with a tappable
 * official action (tel:/link), the source link, and its last-verified date. No
 * step text is model-generated at runtime.
 */
import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import { getStrings } from "@/lib/i18n";
import { PLAYBOOK, type PlaybookBranch, type PlaybookStep } from "@/playbook/register";

function formatDate(iso: string, locale: Locale): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale === "hi" ? "hi-IN" : "en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function Step({ step, index, locale }: { step: PlaybookStep; index: number; locale: Locale }) {
  const t = getStrings(locale);
  return (
    <li className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="flex gap-3">
        <span
          aria-hidden
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-900 text-sm font-bold text-white"
        >
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-gray-900">{step.title[locale]}</h3>
          <p className="mt-1 text-sm leading-relaxed text-gray-700">{step.body[locale]}</p>

          {step.action && (
            <a
              href={step.action.kind === "tel" ? `tel:${step.action.value}` : step.action.value}
              target={step.action.kind === "link" ? "_blank" : undefined}
              rel={step.action.kind === "link" ? "noopener noreferrer" : undefined}
              className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-700"
            >
              {step.action.kind === "tel" ? "📞" : "↗"} {step.action.label[locale]}
            </a>
          )}

          <p className="mt-2 text-xs text-gray-500">
            {t.sourceLabel}:{" "}
            <a
              href={step.source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-gray-700"
            >
              {step.source.label[locale]}
            </a>{" "}
            · {t.lastVerifiedLabel}: {formatDate(step.source.lastVerified, locale)}
          </p>
        </div>
      </div>
    </li>
  );
}

function Branch({ branch, locale }: { branch: PlaybookBranch; locale: Locale }) {
  const t = getStrings(locale);
  return (
    <div className="mt-4">
      {branch.urgent && (
        <div
          role="alert"
          className="rounded-lg border-2 border-red-700 bg-red-50 p-3 text-sm font-semibold text-red-900"
        >
          ⏱ {t.goldenHourBanner}
        </div>
      )}
      <ol className="mt-4 space-y-3">
        {branch.steps.map((step, i) => (
          <Step key={step.id} step={step} index={i} locale={locale} />
        ))}
      </ol>
      {branch.note && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">⚠ {branch.note[locale]}</p>
      )}
    </div>
  );
}

export default function Playbook({ locale }: { locale: Locale }) {
  const t = getStrings(locale);
  const [paid, setPaid] = useState<null | boolean>(null);

  const base = "flex-1 min-h-12 rounded-lg border-2 px-4 py-3 text-sm font-semibold transition-colors";
  const active = "border-gray-900 bg-gray-900 text-white";
  const idle = "border-gray-300 bg-white text-gray-800 hover:border-gray-500";

  return (
    <section className="mt-8" aria-labelledby="playbook-heading">
      <h2 id="playbook-heading" className="text-lg font-bold text-gray-900">
        {t.playbookHeading}
      </h2>
      <p className="mt-2 text-sm font-medium text-gray-800">{t.branchQuestion}</p>

      <div className="mt-3 flex gap-3" role="group" aria-label={t.branchQuestion}>
        <button
          type="button"
          aria-pressed={paid === true}
          onClick={() => setPaid(true)}
          className={`${base} ${paid === true ? active : idle}`}
        >
          {t.branchYes}
        </button>
        <button
          type="button"
          aria-pressed={paid === false}
          onClick={() => setPaid(false)}
          className={`${base} ${paid === false ? active : idle}`}
        >
          {t.branchNo}
        </button>
      </div>

      {paid === true && <Branch branch={PLAYBOOK.already_paid} locale={locale} />}
      {paid === false && <Branch branch={PLAYBOOK.not_paid} locale={locale} />}

      <p className="mt-4 text-xs text-gray-400">{t.reviewNote}</p>
    </section>
  );
}
