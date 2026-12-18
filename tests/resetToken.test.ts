import test from "node:test";
import assert from "node:assert/strict";
import {
  RESET_TOKEN_TTL_MINUTES,
  generateResetToken,
  hashResetToken,
  isResetTokenExpired,
} from "../src/lib/resetToken";

test("generateResetToken returns a 64-char hex token with a matching hash", () => {
  const { token, hash } = generateResetToken();
  assert.match(token, /^[0-9a-f]{64}$/);
  assert.equal(hash, hashResetToken(token));
});

test("expiresAt reflects the configured TTL", () => {
  const now = Date.UTC(2026, 0, 1, 0, 0, 0);
  const { expiresAt } = generateResetToken(30, now);
  assert.equal(Date.parse(expiresAt), now + 30 * 60 * 1000);
  assert.equal(RESET_TOKEN_TTL_MINUTES, 60);
});

test("tokens are unique per call", () => {
  assert.notEqual(generateResetToken().token, generateResetToken().token);
});

test("hashResetToken is deterministic and differs across tokens", () => {
  assert.equal(hashResetToken("abc"), hashResetToken("abc"));
  assert.notEqual(hashResetToken("abc"), hashResetToken("xyz"));
});

test("isResetTokenExpired handles missing, invalid, past and future values", () => {
  const now = Date.now();
  assert.equal(isResetTokenExpired(undefined), true);
  assert.equal(isResetTokenExpired(null), true);
  assert.equal(isResetTokenExpired("not-a-date"), true);
  assert.equal(
    isResetTokenExpired(new Date(now - 1000).toISOString(), now),
    true,
  );
  assert.equal(
    isResetTokenExpired(new Date(now + 60_000).toISOString(), now),
    false,
  );
});
