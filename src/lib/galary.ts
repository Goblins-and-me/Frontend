"use server";

import { z } from "zod";

import { getBackendRequestContext } from "@/lib/backendAuth";
import throwRequestError from "@/lib/throwError";
import {
  CatalogProductApiSchema,
  toProduct,
} from "@/lib/schemas/product";
import type { Product } from "@/types/product";

export async function fetchAdminProducts(): Promise<Product[]> {
  const { backendUrl, headers } = await getBackendRequestContext();

  const response = await fetch(`${backendUrl}/api/products`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throwRequestError("Не удалось загрузить каталог товаров", response);
  }

  const raw: unknown = await response.json();
  const products = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && "items" in raw
      ? raw.items
      : null;

  const parsed = z.array(CatalogProductApiSchema).safeParse(products);
  if (!parsed.success) {
    throw new Error("Backend вернул каталог товаров в неверном формате.");
  }

  return parsed.data.map(toProduct);
}

/** Полная карточка товара: список `/api/products` не содержит начинок и веса. */
export async function fetchProductById(id: string): Promise<Product | null> {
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
    throwRequestError("Не удалось загрузить товар", response);
  }

  const raw: unknown = await response.json();
  const candidate =
    raw && typeof raw === "object" && "product" in raw ? raw.product : raw;

  const parsed = CatalogProductApiSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new Error("Backend вернул товар в неверном формате.");
  }

  return toProduct(parsed.data);
}
