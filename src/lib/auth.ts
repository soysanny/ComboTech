import { cookies } from "next/headers";
import type { UserRole } from "@/types/common";
import { signToken, verifyToken, type TokenPayload } from "./token";

export { signToken, verifyToken };
export type { TokenPayload };

function extractToken(request?: Request): string | null {
  if (request) {
    const authHeader = request.headers.get("Authorization");
    if (authHeader?.startsWith("Bearer ")) {
      return authHeader.slice(7);
    }
  }
  return null;
}

export async function getAuth(
  request?: Request,
): Promise<{ userId: string; role: UserRole } | null> {
  let token = extractToken(request);
  if (!token) {
    const cookieStore = await cookies();
    token = cookieStore.get("token")?.value ?? null;
  }
  if (!token) return null;
  return verifyToken(token);
}

export function unauthorized() {
  return Response.json(
    { message: "Unauthorized", status: 401 },
    { status: 401 },
  );
}

export function forbidden() {
  return Response.json({ message: "Forbidden", status: 403 }, { status: 403 });
}
