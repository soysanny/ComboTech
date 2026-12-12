import { NextResponse } from "next/server";
import { paginate, saveCollection } from "@/lib/db";
import { readJsonBody } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import {
  requireSuperAdmin,
  toPublicAdmin,
  type AdminUserRecord,
} from "@/lib/adminGuard";
import { createAdminSchema } from "@/features/admin/lib/adminAccountValidation";

export async function GET(request: Request) {
  const result = await requireSuperAdmin(request);
  if (!result.ok) return result.error;

  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get("page") ?? "1");
  const pageSize = Number(searchParams.get("pageSize") ?? "10");

  const admins = result.users
    .filter((user) => user.role === "admin")
    .map(toPublicAdmin);

  return NextResponse.json(paginate(admins, page, pageSize));
}

export async function POST(request: Request) {
  const result = await requireSuperAdmin(request);
  if (!result.ok) return result.error;

  const json = await readJsonBody(request);
  if (!json.ok) return json.response;

  const parsed = createAdminSchema.safeParse(json.data);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid admin data", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const name = parsed.data.name;
  const email = parsed.data.email.trim().toLowerCase();
  const password = parsed.data.password;

  if (result.users.some((user) => user.email?.toLowerCase() === email)) {
    return NextResponse.json(
      { message: "An account with that email already exists." },
      { status: 409 },
    );
  }

  const newAdmin: AdminUserRecord = {
    id: `user-admin-${Date.now()}`,
    name,
    email,
    role: "admin",
    passwordHash: hashPassword(password),
    blocked: false,
    createdAt: new Date().toISOString(),
  };

  result.users.push(newAdmin);
  await saveCollection("users", result.users);

  return NextResponse.json({ data: toPublicAdmin(newAdmin) }, { status: 201 });
}
