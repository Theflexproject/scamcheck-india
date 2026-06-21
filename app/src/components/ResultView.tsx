"use client";

/**
 * Result view: the verdict (icon + text), the plain-language reasons with their
 * sources, the standing disclaimers (rendered bilingually from i18n so they are
 * always correct), and the "what to do now" playbook.
 */
import type { Verdict } from "@/lib/types";
import type { Locale } from "@/lib/i18n";
import { getStrings } from "@/lib/i18n";
import VerdictBadge from "./VerdictBadge";
import Playbook from "./Playbook";

export interface CheckResultData {
  verdict: Verdict;
  reasons: string[];
  disclaimers: string[];
  meta?: { extractedText?: string };
}

export default function ResultView({
  result,
  locale,
}: {
  result: CheckResultData;
  locale: Locale;
}) {
  const t = getStrings(locale);
  const showNoFlag = result.verdict === "SAFE" || result.verdict === "COULD_NOT_VERIFY";

  return (
    <section className="mt-8" aria-live="polite">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
        {t.verdictHeading}
      </h2>
      <VerdictBadge
        verdict={result.verdict}
        label={t.verdictLabel[result.verdict]}
        framing={t.verdictFraming[result.verdict]}
      />

      {result.reasons.length > 0 && (
        <div className="mt-6">
          <h2 className="text-sm font-semibold text-gray-900">{t.whyHeading}</h2>
          <ul className="mt-2 space-y-2">
            {result.reasons.map((r, i) => (
              <li key={i} className="flex gap-2 text-sm leading-relaxed text-gray-800">
                <span aria-hidden className="mt-0.5 shrink-0 text-gray-400">
                  •
                </span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {result.meta?.extractedText && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-semibold text-gray-900">
            {t.screenshotTextHeading}
          </summary>
          <pre className="mt-2 whitespace-pre-wrap rounded-md bg-gray-50 p-3 text-xs text-gray-700">
            {result.meta.extractedText}
          </pre>
        </details>
      )}

      {/* Standing disclaimers — always attached (docs/verdict-rulebook.md). */}
      <div className="mt-6 space-y-1 border-t border-gray-200 pt-4 text-xs text-gray-500">
        <p>{t.disclaimerAlways}</p>
        {showNoFlag && <p>{t.disclaimerNoFlag}</p>}
      </div>

      <Playbook locale={locale} />
    </section>
  );
}
