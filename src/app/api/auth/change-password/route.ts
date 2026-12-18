import { NextResponse } from "next/server";
import { getCollection, saveCollection } from "@/lib/db";
import { getAuth, unauthorized } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { readJsonBody } from "@/lib/http";
import { rateLimit, retryAfterSeconds } from "@/lib/rateLimit";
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
  const auth = await getAuth(request);
  if (!auth) return unauthorized();

  const json = await readJsonBody<{
    currentPassword?: string;
    newPassword?: string;
  }>(request);
  if (!json.ok) return json.response;

  const currentPassword = json.data.currentPassword ?? "";
  const newPassword = json.data.newPassword ?? "";

  if (!currentPassword || !newPassword) {
    return badRequest("Current and new password are required");
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return badRequest(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    );
  }

  const limit = rateLimit(`change-password:${auth.userId}`, {
    limit: 5,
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

  const users = await getCollection<UserRecord>("users");
  const user = users.find((candidate) => candidate.id === auth.userId);
  if (!user) return unauthorized();

  if (!verifyPassword(currentPassword, user.passwordHash)) {
    return badRequest("Current password is incorrect");
  }
  if (verifyPassword(newPassword, user.passwordHash)) {
    return badRequest(
      "New password must be different from the current password",
    );
  }

  user.passwordHash = hashPassword(newPassword);
  delete user.resetTokenHash;
  delete user.resetTokenExpiresAt;
  await saveCollection("users", users);

  return NextResponse.json({ message: "Password updated." });
}
