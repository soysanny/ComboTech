import { createHash, randomBytes } from "node:crypto";

/**
 * Password-reset token helpers (pure, no Next.js imports) so they can be
 * unit-tested. The raw token is emailed to the user; only its SHA-256 hash is
 * stored in the database, so a database leak does not expose usable tokens.
 */

export const RESET_TOKEN_TTL_MINUTES = 60;

export interface GeneratedResetToken {
  /** Raw token to put in the emailed link. Never stored. */
  token: string;
  /** Hash to persist on the user record. */
  hash: string;
  /** ISO timestamp after which the token is invalid. */
  expiresAt: string;
}

export function hashResetToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function generateResetToken(
  ttlMinutes: number = RESET_TOKEN_TTL_MINUTES,
  now: number = Date.now(),
): GeneratedResetToken {
  const token = randomBytes(32).toString("hex");
  return {
    token,
    hash: hashResetToken(token),
    expiresAt: new Date(now + ttlMinutes * 60 * 1000).toISOString(),
  };
}

export function isResetTokenExpired(
  expiresAt: string | null | undefined,
  now: number = Date.now(),
): boolean {
  if (!expiresAt) return true;
  const timestamp = Date.parse(expiresAt);
  if (Number.isNaN(timestamp)) return true;
  return timestamp <= now;
}
