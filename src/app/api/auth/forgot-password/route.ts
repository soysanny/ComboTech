import { NextResponse } from "next/server";
import { getCollection, saveCollection } from "@/lib/db";
import { getClientIp, readJsonBody } from "@/lib/http";
import { rateLimit, retryAfterSeconds } from "@/lib/rateLimit";
import { RESET_TOKEN_TTL_MINUTES, generateResetToken } from "@/lib/resetToken";
import { sendPasswordResetEmail } from "@/lib/email";
import type { AuthUser } from "@/redux/slices/authSlice";

interface UserRecord extends AuthUser {
  passwordHash: string;
  blocked?: boolean;
  createdAt: string;
  resetTokenHash?: string;
  resetTokenExpiresAt?: string;
}

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 10;
const MAX_PER_EMAIL = 3;

const GENERIC_RESPONSE = {
  message: "If an account with that email exists, a reset link has been sent.",
};

function rateLimited(retryAfterMs: number) {
  return NextResponse.json(
    {
      message: "Too many reset requests. Please try again later.",
      status: 429,
    },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSeconds(retryAfterMs)) },
    },
  );
}

export async function POST(request: Request) {
  const json = await readJsonBody<{ email?: string }>(request);
  if (!json.ok) return json.response;

  const email = json.data.email?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { message: "Enter a valid email address", status: 400 },
      { status: 400 },
    );
  }

  const ip = getClientIp(request);
  const ipLimit = rateLimit(`forgot-ip:${ip}`, {
    limit: MAX_PER_IP,
    windowMs: WINDOW_MS,
  });
  if (!ipLimit.allowed) return rateLimited(ipLimit.retryAfterMs);

  const emailLimit = rateLimit(`forgot-email:${email}`, {
    limit: MAX_PER_EMAIL,
    windowMs: WINDOW_MS,
  });
  if (!emailLimit.allowed) return rateLimited(emailLimit.retryAfterMs);

  try {
    const users = await getCollection<UserRecord>("users");
    const user = users.find(
      (candidate) => candidate.email?.toLowerCase() === email,
    );

    // Only existing, active admin accounts receive a reset email. The response
    // is identical either way so the endpoint cannot enumerate accounts.
    if (user && user.role === "admin" && !user.blocked) {
      const { token, hash, expiresAt } = generateResetToken();
      user.resetTokenHash = hash;
      user.resetTokenExpiresAt = expiresAt;
      await saveCollection("users", users);

      const origin =
        process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
      const resetLink = `${origin.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(
        token,
      )}`;

      const sent = await sendPasswordResetEmail({
        toEmail: user.email,
        toName: user.name,
        resetLink,
        expiresMinutes: RESET_TOKEN_TTL_MINUTES,
      });

      if (!sent && process.env.NODE_ENV !== "production") {
        console.warn(
          `[forgot-password] Email not sent. Reset link for ${user.email}: ${resetLink}`,
        );
      }
    }

    return NextResponse.json(GENERIC_RESPONSE);
  } catch (error) {
    console.error("[forgot-password] request failed:", error);
    // Still return the generic response so failures don't leak account state.
    return NextResponse.json(GENERIC_RESPONSE);
  }
}
