/**
 * Structured, PII-safe logging + error capture.
 *
 * Emits single-line JSON so logs are queryable in Vercel/any aggregator. NEVER
 * pass raw user input (messages, screenshots, identifiers, emails) here — only
 * metadata, counts, hashes, and verdicts. `captureError` is the central error
 * sink; it forwards to Sentry when configured (SENTRY_DSN + @sentry/nextjs),
 * otherwise it logs structured. See docs note in PROGRESS for enabling Sentry.
 */
type Level = "info" | "warn" | "error";

// Keys that must never appear in logs; redacted defensively if passed.
const PII_KEYS = new Set([
  "text",
  "url",
  "imageBase64",
  "email",
  "identifier",
  "message",
  "name",
  "encryptedPayload",
  "reason",
  "note",
]);

function redact(fields: Record<string, unknown> = {}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = PII_KEYS.has(k) ? "[redacted]" : v;
  }
  return out;
}

function emit(level: Level, event: string, fields?: Record<string, unknown>) {
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...redact(fields) });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export const log = {
  info: (event: string, fields?: Record<string, unknown>) => emit("info", event, fields),
  warn: (event: string, fields?: Record<string, unknown>) => emit("warn", event, fields),
  error: (event: string, fields?: Record<string, unknown>) => emit("error", event, fields),
};

/**
 * Central error capture. Logs structured (no PII) and forwards to Sentry if it
 * is installed + configured. Optional dependency: stays a no-op when absent so
 * the build never depends on it.
 */
export async function captureError(
  err: unknown,
  context: { route?: string; event?: string } & Record<string, unknown> = {},
): Promise<void> {
  const message = err instanceof Error ? err.message : String(err);
  log.error(context.event ?? "error", { ...context, message });

  if (!process.env.SENTRY_DSN) return;
  try {
    // Dynamic, optional import — only used if the package is installed.
    const mod = "@sentry/nextjs";
    const Sentry = (await import(/* webpackIgnore: true */ mod).catch(() => null)) as {
      captureException?: (e: unknown, hint?: unknown) => void;
    } | null;
    Sentry?.captureException?.(err, { extra: redact(context) });
  } catch {
    /* never let logging throw */
  }
}
