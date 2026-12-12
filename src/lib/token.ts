import { createHmac, timingSafeEqual } from "node:crypto";
import type { UserRole } from "@/types/common";

/**
 * Pure HS256 token helpers (no Next.js imports) so they can be unit-tested and
 * reused by server code. The matching verification also runs in `src/proxy.ts`
 * via Web Crypto because that file must stay edge-runtime compatible.
 */

export interface TokenPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

const DEV_FALLBACK_SECRET = "svc-store-dev-secret-key-change-in-production";

/**
 * Resolve the signing secret lazily so a missing AUTH_SECRET fails fast at
 * request time in production instead of silently using the dev fallback.
 */
export function getTokenSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "AUTH_SECRET environment variable is required in production.",
    );
  }
  return DEV_FALLBACK_SECRET;
}

function base64UrlEncode(data: string): string {
  return Buffer.from(data).toString("base64url");
}

function base64UrlDecode(data: string): string {
  return Buffer.from(data, "base64url").toString("utf-8");
}

export function signToken(userId: string, role: UserRole): string {
  const header = { alg: "HS256", typ: "JWT" };
  const payload: TokenPayload = {
    userId,
    role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const input = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
    JSON.stringify(payload),
  )}`;
  const signature = createHmac("sha256", getTokenSecret())
    .update(input)
    .digest("base64url");
  return `${input}.${signature}`;
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;

    const expected = createHmac("sha256", getTokenSecret())
      .update(`${header}.${payload}`)
      .digest();
    const provided = Buffer.from(signature, "base64url");
    if (
      expected.length !== provided.length ||
      !timingSafeEqual(expected, provided)
    ) {
      return null;
    }

    const decoded = JSON.parse(base64UrlDecode(payload)) as TokenPayload;
    if (typeof decoded.exp !== "number" || decoded.exp < Date.now()) {
      return null;
    }
    if (decoded.role !== "admin" && decoded.role !== "user") return null;
    if (typeof decoded.userId !== "string") return null;
    return decoded;
  } catch {
    return null;
  }
}
