import test from "node:test";
import assert from "node:assert/strict";
import { signToken, verifyToken } from "../src/lib/token";

const SECRET = "test-secret-0000000000000000000000000000";
process.env.AUTH_SECRET = SECRET;

test("signToken/verifyToken round-trips the payload", () => {
  const token = signToken("user-admin-1", "admin");
  const payload = verifyToken(token);
  assert.ok(payload);
  assert.equal(payload?.userId, "user-admin-1");
  assert.equal(payload?.role, "admin");
  assert.ok(payload && payload.exp > Date.now());
});

test("a token with a tampered payload is rejected", () => {
  const token = signToken("user-shopper-1", "user");
  const [header, payload, signature] = token.split(".");

  const decoded = JSON.parse(
    Buffer.from(payload, "base64url").toString("utf-8"),
  );
  decoded.role = "admin";
  const forgedPayload = Buffer.from(JSON.stringify(decoded)).toString(
    "base64url",
  );

  assert.equal(verifyToken(`${header}.${forgedPayload}.${signature}`), null);
});

test("a token signed with a different secret is rejected", () => {
  process.env.AUTH_SECRET = "a-completely-different-secret";
  const token = signToken("user-admin-1", "admin");
  process.env.AUTH_SECRET = SECRET;

  assert.equal(verifyToken(token), null);
});

test("malformed tokens are rejected", () => {
  assert.equal(verifyToken(""), null);
  assert.equal(verifyToken("a.b"), null);
  assert.equal(verifyToken("a.b.c.d"), null);
  assert.equal(verifyToken("not-a-token"), null);
});
