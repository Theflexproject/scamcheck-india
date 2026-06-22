/**
 * Abuse / input-hardening helpers: size caps, payload-size guard, honeypot.
 */

/** Hard input limits. Reject anything larger before doing expensive work. */
export const LIMITS = {
  TEXT: 10_000,
  URL: 2_048,
  /** base64 string length (~5 MB binary). */
  IMAGE_BASE64: 7_000_000,
  NOTE: 2_000,
  MESSAGE: 4_000,
  NAME: 120,
  /** Max JSON request body size in bytes. */
  JSON_BYTES: 8_000_000,
} as const;

/** True if Content-Length declares a body larger than `maxBytes`. */
export function contentLengthExceeded(req: Request, maxBytes: number): boolean {
  const len = Number(req.headers.get("content-length") ?? 0);
  return Number.isFinite(len) && len > maxBytes;
}

/**
 * Honeypot: forms include a hidden field a human never fills. If it's present
 * and non-empty, it's almost certainly a bot — reject silently.
 */
export function honeypotTripped(body: { website?: unknown }): boolean {
  const v = body?.website;
  return typeof v === "string" && v.trim().length > 0;
}

export function payloadTooLarge(): Response {
  return Response.json({ error: "Input is too large." }, { status: 413 });
}

export function badRequest(message: string): Response {
  return Response.json({ error: message }, { status: 400 });
}
