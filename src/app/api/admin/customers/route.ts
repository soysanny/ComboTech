import { NextResponse } from "next/server";
import { getCollection, paginate } from "@/lib/db";
import { getAuth, unauthorized } from "@/lib/auth";

interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: string;
  blocked?: boolean;
  createdAt: string;
}

/** Whitelist safe fields so password/reset hashes never leave the server. */
function toPublicUser(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    role: user.role,
    blocked: user.blocked,
    createdAt: user.createdAt,
  };
}

export async function GET(request: Request) {
  const auth = await getAuth(request);
  if (!auth || auth.role !== "admin") return unauthorized();

  const { searchParams } = new URL(request.url);
  const page = Number(searchParams.get("page") ?? "1");
  const pageSize = Number(searchParams.get("pageSize") ?? "10");

  const users = await getCollection<UserRecord>("users");
  const customers = users.filter((u) => u.role === "user").map(toPublicUser);
  return NextResponse.json(paginate(customers, page, pageSize));
}
