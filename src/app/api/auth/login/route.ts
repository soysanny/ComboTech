import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { signToken } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";
import { isSuperAdminEmail } from "@/lib/roles";
import { getClientIp, readJsonBody } from "@/lib/http";
import { rateLimit, resetRateLimit, retryAfterSeconds } from "@/lib/rateLimit";
import type { AuthUser } from "@/redux/slices/authSlice";

interface UserRecord extends AuthUser {
  passwordHash: string;
  blocked?: boolean;
  createdAt: string;
}

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IDENTITY = 5;
const MAX_PER_IP = 25;

export async function POST(request: Request) {
  const json = await readJsonBody<{ email?: string; password?: string }>(
    request,
  );
  if (!json.ok) return json.response;

  const { email, password } = json.data;

  if (!email || !password) {
    return NextResponse.json(
      { message: "Email and password are required", status: 400 },
      { status: 400 },
    );
  }

  // Throttle by IP so one client cannot spray many accounts...
  const ip = getClientIp(request);
  const ipLimit = rateLimit(`login-ip:${ip}`, {
    limit: MAX_PER_IP,
    windowMs: WINDOW_MS,
  });
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        message: "Too many login attempts. Please try again later.",
        status: 429,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds(ipLimit.retryAfterMs)),
        },
      },
    );
  }

  // ...and by (IP + email) so a single account cannot be brute-forced.
  const identityKey = `login:${ip}:${email.toLowerCase()}`;
  const identityLimit = rateLimit(identityKey, {
    limit: MAX_PER_IDENTITY,
    windowMs: WINDOW_MS,
  });
  if (!identityLimit.allowed) {
    return NextResponse.json(
      {
        message: "Too many login attempts. Please try again later.",
        status: 429,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds(identityLimit.retryAfterMs)),
        },
      },
    );
  }

  try {
    const users = await getCollection<UserRecord>("users");
    const user = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase(),
    );

    if (!user) {
      return NextResponse.json(
        { message: "Invalid email or password", status: 401 },
        { status: 401 },
      );
    }

    if (!verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { message: "Invalid email or password", status: 401 },
        { status: 401 },
      );
    }

    if (user.blocked) {
      return NextResponse.json(
        { message: "Account has been blocked", status: 403 },
        { status: 403 },
      );
    }

    // Storefront has no customer accounts — only staff portals can sign in.
    if (user.role !== "admin") {
      return NextResponse.json(
        { message: "This account is not permitted to sign in.", status: 403 },
        { status: 403 },
      );
    }

    // Successful login clears the failed-attempt counter for this identity.
    resetRateLimit(identityKey);

    const token = signToken(user.id, user.role);
    const response = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
        avatarUrl: user.avatarUrl,
        isSuperAdmin: isSuperAdminEmail(user.email),
      },
    });

    const secure = process.env.NODE_ENV === "production";
    // The signed token lives only in an httpOnly cookie. The proxy and the API
    // routes verify its signature; it is never exposed to client JavaScript.
    const cookieOptions = {
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
      sameSite: "lax" as const,
      httpOnly: true,
      secure,
    };
    response.cookies.set("token", token, cookieOptions);
    // Clear any legacy unsigned session cookie from older builds.
    response.cookies.set("svc_session", "", { path: "/", maxAge: 0 });

    return response;
  } catch {
    return NextResponse.json(
      { message: "Authentication failed. Please try again.", status: 500 },
      { status: 500 },
    );
  }
}
