/**
 * Authenticated encryption for the ephemeral PII store (`pii_blobs`).
 *
 * Raw screenshots / raw identifiers are encrypted at rest with AES-256-GCM and
 * auto-purged by the retention job. The key comes from `PII_ENCRYPTION_KEY`
 * (32 bytes, hex or base64). A dev-only fallback is derived if it is unset so
 * local dev works; production REQUIRES a real key.
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "node:crypto";

const IV_LEN = 12;
const TAG_LEN = 16;

function key(): Buffer {
  const raw = process.env.PII_ENCRYPTION_KEY;
  if (raw) {
    const buf = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");
    if (buf.length === 32) return buf;
    throw new Error("PII_ENCRYPTION_KEY must be 32 bytes (hex-64 or base64).");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("PII_ENCRYPTION_KEY must be set in production.");
  }
  // Deterministic dev-only key.
  return scryptSync("dev-only-insecure-pii-key", "scamcheck-dev-salt", 32);
}

/** Encrypt a UTF-8 string → base64(iv | tag | ciphertext). */
export function encryptPii(plaintext: string): string {
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const ct = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ct]).toString("base64");
}

/** Decrypt a payload produced by `encryptPii`. */
export function decryptPii(payload: string): string {
  const buf = Buffer.from(payload, "base64");
  const iv = buf.subarray(0, IV_LEN);
  const tag = buf.subarray(IV_LEN, IV_LEN + TAG_LEN);
  const ct = buf.subarray(IV_LEN + TAG_LEN);
  const decipher = createDecipheriv("aes-256-gcm", key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8");
}
