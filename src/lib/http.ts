import { NextResponse } from "next/server";

export type JsonBodyResult<T> =
  { ok: true; data: T } | { ok: false; response: NextResponse };

/** Parse a JSON request body, returning a ready 400 response when invalid. */
export async function readJsonBody<T = unknown>(
  request: Request,
): Promise<JsonBodyResult<T>> {
  try {
    const data = (await request.json()) as T;
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { message: "Invalid request body", status: 400 },
        { status: 400 },
      ),
    };
  }
}

/** Best-effort client IP for rate limiting behind a proxy/CDN. */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
