import test from "node:test";
import assert from "node:assert/strict";
import {
  rateLimit,
  resetRateLimit,
  retryAfterSeconds,
} from "../src/lib/rateLimit";

test("allows requests up to the limit, then blocks", () => {
  const key = `bucket-${Math.random()}`;
  const options = { limit: 3, windowMs: 60_000 };

  assert.equal(rateLimit(key, options).allowed, true);
  assert.equal(rateLimit(key, options).allowed, true);
  const third = rateLimit(key, options);
  assert.equal(third.allowed, true);
  assert.equal(third.remaining, 0);

  const fourth = rateLimit(key, options);
  assert.equal(fourth.allowed, false);
  assert.ok(fourth.retryAfterMs > 0);
});

test("resetRateLimit clears a bucket", () => {
  const key = `reset-${Math.random()}`;
  const options = { limit: 1, windowMs: 60_000 };

  assert.equal(rateLimit(key, options).allowed, true);
  assert.equal(rateLimit(key, options).allowed, false);
  resetRateLimit(key);
  assert.equal(rateLimit(key, options).allowed, true);
});

test("an expired window allows requests again", async () => {
  const key = `expire-${Math.random()}`;
  const options = { limit: 1, windowMs: 20 };

  assert.equal(rateLimit(key, options).allowed, true);
  assert.equal(rateLimit(key, options).allowed, false);
  await new Promise((resolve) => setTimeout(resolve, 40));
  assert.equal(rateLimit(key, options).allowed, true);
});

test("retryAfterSeconds rounds up to whole seconds, minimum 1", () => {
  assert.equal(retryAfterSeconds(0), 1);
  assert.equal(retryAfterSeconds(1), 1);
  assert.equal(retryAfterSeconds(1001), 2);
  assert.equal(retryAfterSeconds(60_000), 60);
});
