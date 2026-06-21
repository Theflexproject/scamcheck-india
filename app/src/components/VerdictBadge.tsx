/**
 * Verdict badge — communicates the verdict with an ICON + a TEXT label, never
 * by colour alone (accessibility: WCAG 1.4.1). Colour is a secondary cue. A
 * distinct shape per verdict means it reads correctly in greyscale too.
 */
import type { Verdict } from "@/lib/types";

interface Props {
  verdict: Verdict;
  label: string;
  framing: string;
}

const STYLES: Record<Verdict, { box: string; icon: string; iconColor: string }> = {
  SAFE: {
    box: "border-green-700 bg-green-50 text-green-900",
    icon: "shield",
    iconColor: "text-green-700",
  },
  CAUTION: {
    box: "border-amber-600 bg-amber-50 text-amber-900",
    icon: "triangle",
    iconColor: "text-amber-700",
  },
  HIGH_RISK: {
    box: "border-red-700 bg-red-50 text-red-900",
    icon: "octagon",
    iconColor: "text-red-700",
  },
  COULD_NOT_VERIFY: {
    box: "border-slate-500 bg-slate-50 text-slate-900",
    icon: "question",
    iconColor: "text-slate-600",
  },
};

function Icon({ name, className }: { name: string; className: string }) {
  const common = {
    className: `h-8 w-8 shrink-0 ${className}`,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (name) {
    case "shield":
      return (
        <svg {...common}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "triangle":
      return (
        <svg {...common}>
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
    case "octagon":
      return (
        <svg {...common}>
          <path d="M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86L7.86 2z" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
      );
  }
}

export default function VerdictBadge({ verdict, label, framing }: Props) {
  const s = STYLES[verdict];
  return (
    <div
      className={`rounded-xl border-2 p-4 ${s.box}`}
      role="status"
      aria-label={`${label}: ${framing}`}
    >
      <div className="flex items-center gap-3">
        <Icon name={s.icon} className={s.iconColor} />
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide opacity-70">
            {/* verdictHeading is supplied by the parent via aria; visible label below */}
          </div>
          <div className="text-2xl font-extrabold leading-tight">{label}</div>
        </div>
      </div>
      <p className="mt-2 text-sm font-medium leading-snug">{framing}</p>
    </div>
  );
}
