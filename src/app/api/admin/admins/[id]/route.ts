import { NextResponse } from "next/server";
import { saveCollection } from "@/lib/db";
import { readJsonBody } from "@/lib/http";
import {
  requireSuperAdmin,
  toPublicAdmin,
  type AdminUserRecord,
} from "@/lib/adminGuard";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, { params }: Params) {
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
  if (target.id === result.auth.userId) {
    return NextResponse.json(
      { message: "You cannot delete your own account.", status: 400 },
      { status: 400 },
    );
  }

  const adminCount = result.users.filter(
    (user) => user.role === "admin",
  ).length;
  if (adminCount <= 1) {
    return NextResponse.json(
      { message: "Cannot delete the last admin account.", status: 400 },
      { status: 400 },
    );
  }

  await saveCollection(
    "users",
    result.users.filter((user) => user.id !== id),
  );

  return NextResponse.json({ success: true });
}

export async function PATCH(request: Request, { params }: Params) {
  const result = await requireSuperAdmin(request);
  if (!result.ok) return result.error;

  const { id } = await params;
  const json = await readJsonBody<{ blocked?: boolean }>(request);
  if (!json.ok) return json.response;

  if (typeof json.data.blocked !== "boolean") {
    return NextResponse.json(
      { message: "`blocked` must be a boolean.", status: 400 },
      { status: 400 },
    );
  }

  const target = result.users.find((user) => user.id === id) as
    AdminUserRecord | undefined;
  if (!target || target.role !== "admin") {
    return NextResponse.json(
      { message: "Admin account not found", status: 404 },
      { status: 404 },
    );
  }
  if (target.id === result.auth.userId && json.data.blocked) {
    return NextResponse.json(
      { message: "You cannot block your own account.", status: 400 },
      { status: 400 },
    );
  }

  target.blocked = json.data.blocked;
  await saveCollection("users", result.users);

  return NextResponse.json({ data: toPublicAdmin(target) });
}
