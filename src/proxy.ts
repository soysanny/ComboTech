import { NextResponse, type NextRequest } from "next/server";
import type { UserRole } from "@/types/common";

/**
 * Single role-based route-guard enforcement point for the role-scoped route
 * groups.
 *
 * NOTE ON LOCATION: Next.js executes this logic from `src/proxy.ts` (or the
 * project root) — never from inside `app/`.
 *
 * The session is read from the httpOnly, HMAC-signed `token` cookie (the same
 * JWT the API routes verify). The signature is checked here with Web Crypto so
 * this file stays runnable in the edge runtime, and a client cannot forge a
 * role by editing an unsigned cookie.
 */

const TOKEN_COOKIE = "token";
const DEV_FALLBACK_SECRET = "svc-store-dev-secret-key-change-in-production";

interface TokenPayload {
  userId: string;
  role: UserRole;
  exp: number;
}

/** Route prefixes that require a specific role. */
const ROLE_PREFIXES: { prefix: string; role: UserRole }[] = [
  { prefix: "/admin", role: "admin" },
];

/**
 * Staff auth page. The storefront has no customer accounts, so the only
 * guarded pages are the staff login and the role-scoped portals.
 */
const AUTH_PREFIXES = ["/login"];

function getSecret(): string | null {
  const secret = process.env.AUTH_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") return null;
  return DEV_FALLBACK_SECRET;
}

function base64UrlToBytes(value: string): Uint8Array<ArrayBuffer> {
  let base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = base64.length % 4;
  if (padding) base64 += "=".repeat(4 - padding);
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function readSession(
  token: string | undefined,
): Promise<TokenPayload | null> {
  if (!token) return null;
  const secret = getSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [header, payload, signature] = parts;

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlToBytes(signature),
      new TextEncoder().encode(`${header}.${payload}`),
    );
    if (!valid) return null;

    const decoded = JSON.parse(
      new TextDecoder().decode(base64UrlToBytes(payload)),
    ) as Partial<TokenPayload>;

    if (typeof decoded.exp !== "number" || decoded.exp < Date.now()) {
      return null;
    }
    if (typeof decoded.userId !== "string") return null;
    if (decoded.role !== "admin" && decoded.role !== "user") return null;

    return { userId: decoded.userId, role: decoded.role, exp: decoded.exp };
  } catch {
    return null;
  }
}

function startsWithAny(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const session = await readSession(request.cookies.get(TOKEN_COOKIE)?.value);

  // 1) Role-scoped portals (admin).
  for (const { prefix, role } of ROLE_PREFIXES) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      if (!session) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl);
      }
      if (session.role !== role) {
        return NextResponse.redirect(new URL("/403", request.url));
      }
      return NextResponse.next();
    }
  }

  // 2) Staff auth pages are for logged-out visitors only.
  if (startsWithAny(pathname, AUTH_PREFIXES) && session) {
    const home = session.role === "admin" ? "/admin/dashboard" : "/";
    return NextResponse.redirect(new URL(home, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/login"],
  missing: [
    { type: "header", key: "next-router-prefetch" },
    { type: "header", key: "purpose", value: "prefetch" },
  ],
};
