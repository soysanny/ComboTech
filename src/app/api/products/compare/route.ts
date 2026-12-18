import { NextResponse } from "next/server";
import { getCollection } from "@/lib/db";
import { readJsonBody } from "@/lib/http";
import type { Product } from "@/features/products/types";

export async function POST(request: Request) {
  const json = await readJsonBody<{ ids?: string[] }>(request);
  if (!json.ok) return json.response;
  const ids = json.data?.ids ?? [];
  const products = await getCollection<Product>("products");
  const data = products.filter((p) => ids.includes(p.id));
  return NextResponse.json({ data });
}
