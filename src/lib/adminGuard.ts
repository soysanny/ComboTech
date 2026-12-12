import { getCollection } from "@/lib/db";
import { getAuth, forbidden, unauthorized } from "@/lib/auth";
import { isSuperAdminEmail } from "@/lib/roles";
import type { UserRole } from "@/types/common";

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: UserRole;
  blocked?: boolean;
  createdAt: string;
  passwordHash?: string;
  resetTokenHash?: string;
  resetTokenExpiresAt?: string;
}

export type SuperAdminResult =
  | { ok: false; error: Response }
  | {
      ok: true;
      auth: { userId: string; role: UserRole };
      users: AdminUserRecord[];
    };

/**
 * Requires an authenticated admin whose email is in SUPER_ADMIN_EMAILS.
 * Returns the full users collection so callers can read/update it.
 */
export async function requireSuperAdmin(
  request: Request,
): Promise<SuperAdminResult> {
  const auth = await getAuth(request);
  if (!auth || auth.role !== "admin") {
    return { ok: false, error: unauthorized() };
  }
  const users = await getCollection<AdminUserRecord>("users");
  const actor = users.find((user) => user.id === auth.userId);
  if (!actor || !isSuperAdminEmail(actor.email)) {
    return { ok: false, error: forbidden() };
  }
  return { ok: true, auth, users };
}

/** Whitelist safe fields; never expose password or reset-token hashes. */
export function toPublicAdmin(user: AdminUserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    blocked: Boolean(user.blocked),
    createdAt: user.createdAt,
    isSuperAdmin: isSuperAdminEmail(user.email),
  };
}
