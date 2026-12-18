import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../src/lib/password";

test("hashPassword produces a scrypt digest that verifies", () => {
  const stored = hashPassword("s3cret!");
  assert.match(stored, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]+$/);
  assert.equal(verifyPassword("s3cret!", stored), true);
});

test("verifyPassword rejects the wrong password", () => {
  const stored = hashPassword("correct-horse");
  assert.equal(verifyPassword("wrong-horse", stored), false);
  assert.equal(verifyPassword("", stored), false);
});

test("verifyPassword rejects malformed stored hashes", () => {
  assert.equal(verifyPassword("x", ""), false);
  assert.equal(verifyPassword("x", "plaintext"), false);
  assert.equal(verifyPassword("x", "scrypt$zz$zz"), false);
  assert.equal(verifyPassword("x", "scrypt$00$"), false);
});

test("salting produces different hashes for the same password", () => {
  assert.notEqual(hashPassword("same-password"), hashPassword("same-password"));
});
