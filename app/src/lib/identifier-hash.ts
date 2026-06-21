/**
 * Normalization + one-way hashing for scam-DB identifiers.
 *
 * The scam database stores ONLY hashed identifiers (CLAUDE.md segregated-storage
 * / DPDP rule) — never a raw phone number, UPI ID, or URL. Identifiers are
 * low-entropy, so a plain hash is rainbow-table-able; we use HMAC-SHA256 with a
 * server-side secret pepper. The same logical identifier must hash identically
 * across checks and reports, so normalization is centralized here.
 */
import { createHmac } from "node:crypto";
import { hostnameOf, registrableDomain } from "@/checkers/link/core";

/** Identifier kinds we are willing to cross-check / accept reports for. */
export const SCAM_IDENTIFIER_TYPES = ["number", "upi", "url", "domain"] as const;
export type ScamIdentifierType = (typeof SCAM_IDENTIFIER_TYPES)[number];

export interface ScamIdentifier {
  type: ScamIdentifierType;
  /** The raw value as seen in this request (used for display + then hashed). */
  value: string;
}

/** Canonical form for an identifier, so equivalent values collide on hash. */
export function normalizeIdentifier(type: ScamIdentifierType, raw: string): string | null {
  const v = raw.trim().toLowerCase();
  if (!v) return null;
  switch (type) {
    case "number": {
      // Indian mobile: keep the last 10 digits (drop +91 / 0 prefixes).
      const digits = v.replace(/\D/g, "");
      const ten = digits.slice(-10);
      return /^[6-9]\d{9}$/.test(ten) ? ten : null;
    }
    case "upi":
      return /^[a-z0-9.\-_]{2,}@[a-z][a-z0-9]{1,}$/.test(v) ? v : null;
    case "domain":
      return registrableDomain(v.replace(/^https?:\/\//, "").split("/")[0]);
    case "url": {
      const host = hostnameOf(v.startsWith("http") ? v : `https://${v}`);
      return host ? registrableDomain(host) : null;
    }
    default:
      return null;
  }
}

/** Resolve the HMAC pepper. A dev fallback is used (with a warning) if unset. */
function pepper(): string {
  const secret = process.env.SCAMDB_HASH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SCAMDB_HASH_SECRET must be set in production.");
  }
  return "dev-only-insecure-scamdb-pepper";
}

/** HMAC-SHA256 of `${type}:${normalized}` → hex. Returns null if not normalizable. */
export function hashIdentifier(type: ScamIdentifierType, raw: string): string | null {
  const normalized = normalizeIdentifier(type, raw);
  if (!normalized) return null;
  return createHmac("sha256", pepper()).update(`${type}:${normalized}`).digest("hex");
}

/** Hash an opaque reporter reference (e.g. an IP) so we never store it raw. */
export function hashReporterRef(raw: string): string {
  return createHmac("sha256", pepper()).update(`reporter:${raw.trim()}`).digest("hex");
}
