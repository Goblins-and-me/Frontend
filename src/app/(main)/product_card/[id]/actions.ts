"use server";

import { getBackendRequestContext } from "@/lib/backendAuth";
import throwRequestError from "@/lib/throwError";
import {
  ProductCardApiSchema,
  toProduct,
} from "@/lib/schemas/product";
import type { Product } from "@/types/product";

export async function getProductCard(id: string): Promise<Product | null> {
  if (!id.trim()) return null;

  const { backendUrl, headers } = await getBackendRequestContext();

  const response = await fetch(
    `${backendUrl}/api/products/${encodeURIComponent(id)}`,
    {
      method: "GET",
      headers,
      cache: "no-store",
    },
  );

  if (response.status === 404) return null;
  if (!response.ok) {
    throwRequestError("Не удалось загрузить карточку товара", response);
  }

  const raw: unknown = await response.json();
  const candidate =
    raw && typeof raw === "object" && "product" in raw ? raw.product : raw;

  const parsed = ProductCardApiSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new Error("Backend вернул карточку товара в неверном формате.");
  }

  return toProduct(parsed.data);
}
