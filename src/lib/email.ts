/**
 * Server-side EmailJS sender for transactional mail (password reset).
 *
 * Uses the EmailJS REST API with the service/public key. A dedicated reset
 * template is recommended so the contact-form template is not reused.
 */

const EMAILJS_ENDPOINT = "https://api.emailjs.com/api/v1.0/email/send";

interface EmailJsConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
  privateKey?: string;
}

function resolveConfig(): EmailJsConfig | null {
  const serviceId =
    process.env.EMAILJS_SERVICE_ID ??
    process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID;
  // A dedicated reset template is required so the contact-form template is
  // never reused for password-reset emails.
  const templateId = process.env.EMAILJS_RESET_TEMPLATE_ID;
  const publicKey =
    process.env.EMAILJS_PUBLIC_KEY ??
    process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY;
  const privateKey = process.env.EMAILJS_PRIVATE_KEY;

  if (!serviceId || !templateId || !publicKey) return null;
  return { serviceId, templateId, publicKey, privateKey };
}

export interface PasswordResetEmailInput {
  toEmail: string;
  toName?: string;
  resetLink: string;
  expiresMinutes: number;
}

/** Returns true when EmailJS accepted the request. Never throws. */
export async function sendPasswordResetEmail({
  toEmail,
  toName,
  resetLink,
  expiresMinutes,
}: PasswordResetEmailInput): Promise<boolean> {
  const config = resolveConfig();
  if (!config) {
    console.error(
      "[email] EmailJS is not configured (service/template/public key missing); password reset email skipped.",
    );
    return false;
  }

  const payload = {
    service_id: config.serviceId,
    template_id: config.templateId,
    user_id: config.publicKey,
    ...(config.privateKey ? { accessToken: config.privateKey } : {}),
    template_params: {
      to_email: toEmail,
      // Also send `email` so templates whose "To Email" uses {{email}} work.
      email: toEmail,
      to_name: toName ?? toEmail,
      reset_link: resetLink,
      expires_minutes: String(expiresMinutes),
      app_name: "CamboTech",
    },
  };

  try {
    const response = await fetch(EMAILJS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(
        `[email] EmailJS send failed (${response.status}): ${detail}`,
      );
      return false;
    }
    return true;
  } catch (error) {
    console.error("[email] EmailJS request error:", error);
    return false;
  }
}
