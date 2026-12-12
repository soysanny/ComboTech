import { NextResponse } from "next/server";
import { getCollection, saveCollection } from "@/lib/db";
import { getClientIp, readJsonBody } from "@/lib/http";
import { rateLimit, retryAfterSeconds } from "@/lib/rateLimit";
import { hashResetToken, isResetTokenExpired } from "@/lib/resetToken";
import { hashPassword } from "@/lib/password";
import type { AuthUser } from "@/redux/slices/authSlice";

interface UserRecord extends AuthUser {
  passwordHash: string;
  resetTokenHash?: string;
  resetTokenExpiresAt?: string;
}

const MIN_PASSWORD_LENGTH = 8;

function badRequest(message: string) {
  return NextResponse.json({ message, status: 400 }, { status: 400 });
}

export async function POST(request: Request) {
  const json = await readJsonBody<{ token?: string; password?: string }>(
    request,
  );
  if (!json.ok) return json.response;

  const token = json.data.token?.trim();
  const password = json.data.password ?? "";

  if (!token || !password) {
    return badRequest("Reset token and new password are required");
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return badRequest(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    );
  }

  const ip = getClientIp(request);
  const limit = rateLimit(`reset-ip:${ip}`, {
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { message: "Too many attempts. Please try again later.", status: 429 },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfterSeconds(limit.retryAfterMs)),
        },
      },
    );
  }

  const tokenHash = hashResetToken(token);
  const users = await getCollection<UserRecord>("users");
  const user = users.find(
    (candidate) =>
      candidate.resetTokenHash && candidate.resetTokenHash === tokenHash,
  );

  if (!user || isResetTokenExpired(user.resetTokenExpiresAt)) {
    return badRequest("This reset link is invalid or has expired.");
  }

  user.passwordHash = hashPassword(password);
  delete user.resetTokenHash;
  delete user.resetTokenExpiresAt;
  await saveCollection("users", users);

  return NextResponse.json({
    message: "Password updated. You can now sign in.",
  });
}
