import { NextResponse } from "next/server";
import { saveCollection } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/adminGuard";
import { sendPasswordResetEmail } from "@/lib/email";
import { generateResetToken, RESET_TOKEN_TTL_MINUTES } from "@/lib/resetToken";

type Params = { params: Promise<{ id: string }> };

/** Owner sends a password-reset email to an admin account. */
export async function POST(request: Request, { params }: Params) {
  const result = await requireSuperAdmin(request);
  if (!result.ok) return result.error;

  const { id } = await params;
  const target = result.users.find((user) => user.id === id);
  if (!target || target.role !== "admin") {
    return NextResponse.json(
      { message: "Admin account not found", status: 404 },
      { status: 404 },
    );
  }

  const { token, hash, expiresAt } = generateResetToken();
  target.resetTokenHash = hash;
  target.resetTokenExpiresAt = expiresAt;
  await saveCollection("users", result.users);

  const origin = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
  const resetLink = `${origin.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(
    token,
  )}`;

  const sent = await sendPasswordResetEmail({
    toEmail: target.email,
    toName: target.name,
    resetLink,
    expiresMinutes: RESET_TOKEN_TTL_MINUTES,
  });

  return NextResponse.json({
    sent,
    message: sent
      ? "Reset email sent."
      : "Could not send email. Check the EmailJS configuration.",
  });
}
