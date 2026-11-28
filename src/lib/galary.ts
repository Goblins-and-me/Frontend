"use server";

import { z } from "zod";

import throwRequestError from "@/lib/throwError";
import {
  CatalogProductApiSchema,
  toProduct,
} from "@/lib/schemas/product";
import type { Product } from "@/types/product";

export async function fetchAdminProducts(): Promise<Product[]> {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) {
    throw new Error("Не задан адрес backend-сервера (BACKEND_URL).");
  }

  const response = await fetch(`${backendUrl}/api/products`, {
    method: "GET",
    headers: { Accept: "application/json" },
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
