import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Password hashing built on Node's `scrypt` (memory-hard KDF) — no external
 * dependency. Stored format: `scrypt$<saltHex>$<hashHex>`.
 */

const SCHEME = "scrypt";
const SALT_BYTES = 16;
const KEY_LENGTH = 64;

/** Hash a plaintext password into a self-describing, salted digest. */
export function hashPassword(password: string): string {
  const salt = randomBytes(SALT_BYTES);
  const derived = scryptSync(password, salt, KEY_LENGTH);
  return `${SCHEME}$${salt.toString("hex")}$${derived.toString("hex")}`;
}

/** Constant-time verification of a plaintext password against a stored hash. */
export function verifyPassword(password: string, stored: string): boolean {
  if (!stored) return false;
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== SCHEME || !saltHex || !hashHex) return false;
  // Reject non-hex or empty components: an invalid digest decodes to a
  // zero-length buffer and would otherwise verify against any password.
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex)) {
    return false;
  }
  const salt = Buffer.from(saltHex, "hex");
  const expected = Buffer.from(hashHex, "hex");
  if (salt.length === 0 || expected.length === 0) return false;
  const derived = scryptSync(password, salt, expected.length);
  return (
    expected.length === derived.length && timingSafeEqual(expected, derived)
  );
}
