/**
 * Owner/super-admin allowlist. These accounts can manage other admin
 * accounts; ordinary admins cannot. Configure via SUPER_ADMIN_EMAILS
 * (comma-separated, case-insensitive).
 */
export function getSuperAdminEmails(): string[] {
  return (process.env.SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return getSuperAdminEmails().includes(email.trim().toLowerCase());
}
