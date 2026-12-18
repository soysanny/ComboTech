import { NextResponse } from "next/server";
import { getCollection, saveCollection } from "@/lib/db";
import { getAuth, unauthorized } from "@/lib/auth";
import { readJsonBody } from "@/lib/http";
import { withCatalogIdentity } from "@/features/products/lib/catalogMeta";
import type { Product } from "@/features/products/types";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuth(request);
  if (!auth || auth.role !== "admin") return unauthorized();

  const { id } = await params;
  const json = await readJsonBody<Partial<Product>>(request);
  if (!json.ok) return json.response;
  const body = json.data;

  const products = await getCollection<Product>("products");
  const index = products.findIndex((p) => p.id === id);
  if (index === -1) {
    return NextResponse.json(
      { message: "Product not found", status: 404 },
      { status: 404 },
    );
  }

  products[index] = withCatalogIdentity<Product>({
    ...products[index],
    ...body,
    id,
    slug: body.name ? slugify(body.name) : products[index].slug,
    updatedAt: new Date().toISOString(),
  });

  await saveCollection("products", products);
  return NextResponse.json({ data: products[index] });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuth(request);
  if (!auth || auth.role !== "admin") return unauthorized();

  const { id } = await params;
  const products = await getCollection<Product>("products");
  const index = products.findIndex((p) => p.id === id);
  if (index === -1) {
    return NextResponse.json(
      { message: "Product not found", status: 404 },
      { status: 404 },
    );
  }

  products.splice(index, 1);
  await saveCollection("products", products);
  return NextResponse.json({ success: true });
}
