import test from "node:test";
import assert from "node:assert/strict";
import { getSuperAdminEmails, isSuperAdminEmail } from "../src/lib/roles";

process.env.SUPER_ADMIN_EMAILS = "Owner@Example.com, second@example.com";

test("getSuperAdminEmails parses, trims and lowercases", () => {
  assert.deepEqual(getSuperAdminEmails(), [
    "owner@example.com",
    "second@example.com",
  ]);
});

test("isSuperAdminEmail matches case-insensitively and trims", () => {
  assert.equal(isSuperAdminEmail("owner@example.com"), true);
  assert.equal(isSuperAdminEmail("  OWNER@EXAMPLE.COM  "), true);
  assert.equal(isSuperAdminEmail("second@example.com"), true);
  assert.equal(isSuperAdminEmail("nope@example.com"), false);
  assert.equal(isSuperAdminEmail(undefined), false);
  assert.equal(isSuperAdminEmail(""), false);
});

test("an empty allowlist matches nothing", () => {
  process.env.SUPER_ADMIN_EMAILS = "";
  assert.deepEqual(getSuperAdminEmails(), []);
  assert.equal(isSuperAdminEmail("owner@example.com"), false);
});
