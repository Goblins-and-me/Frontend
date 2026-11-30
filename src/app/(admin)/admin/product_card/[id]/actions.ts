"use server";

import { getBackendContext } from "@/lib/backendAuth";
import throwRequestError from "@/lib/throwError";
import {
  AdminProductInputSchema,
  CatalogProductApiSchema,
  CatalogProductWriteSchema,
  toProduct,
} from "@/lib/schemas/product";
import type {
  AdminProductApi,
  AdminProductCreateRequest,
  AdminProductUpdateRequest,
} from "@/types/adminCake";
import type {
  CatalogProductWriteInput,
  CatalogProductWritePayload,
} from "@/lib/schemas/product";

function parseCreatedProduct(raw: unknown): AdminProductApi {
  const candidate =
    raw && typeof raw === "object" && "product" in raw ? raw.product : raw;

  const parsed = CatalogProductApiSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new Error("Backend вернул созданный товар в неверном формате.");
  }

  return toProduct(parsed.data);
}

export async function createAdminProduct(
  product: AdminProductCreateRequest,
): Promise<AdminProductApi> {
  // 1. Авторизация и роль — до валидации и запроса к бэкенду.
  const { backendUrl, headers } = await getBackendContext({
    role: "admin",
    json: true,
  });

  // 2. Валидация границы: лишние поля отбрасываются, значения нормализуются.
  const input = AdminProductInputSchema.parse(product);

  const response = await fetch(`${backendUrl}/api/admin/products`, {
    method: "POST",
    headers,
    body: JSON.stringify(input),
    cache: "no-store",
  });

  if (!response.ok) {
    throwRequestError("Не удалось создать товар", response);
  }

  return parseCreatedProduct(await response.json());
}

export async function updateAdminProduct(
  id: string,
  product: AdminProductUpdateRequest,
): Promise<void> {
  const { backendUrl, headers } = await getBackendContext({
    role: "admin",
    json: true,
  });

  if (!id.trim()) {
    throw new Error("Не указан товар для обновления.");
  }

  const input = AdminProductInputSchema.parse(product);

  const response = await fetch(
    `${backendUrl}/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      headers,
      body: JSON.stringify(input),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось обновить товар", response);
  }
}

export async function deleteAdminProduct(id: string): Promise<void> {
  const { backendUrl, headers } = await getBackendContext({ role: "admin" });

  if (!id.trim()) {
    throw new Error("Не указан товар для удаления.");
  }

  const response = await fetch(
    `${backendUrl}/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "DELETE",
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось удалить товар", response);
  }
}

/** Создание товара по актуальному контракту с filling_ids/decoration_ids. */
export async function createAdminProductWithOptions(
  product: CatalogProductWriteInput,
): Promise<AdminProductApi> {
  const { backendUrl, headers } = await getBackendContext({
    role: "admin",
    json: true,
  });

  const input: CatalogProductWritePayload =
    CatalogProductWriteSchema.parse(product);

  const response = await fetch(`${backendUrl}/api/admin/products`, {
    method: "POST",
    headers,
    body: JSON.stringify(input),
    cache: "no-store",
  });

  if (!response.ok) {
    throwRequestError("Не удалось создать товар", response);
  }

  return parseCreatedProduct(await response.json());
}

/** Обновление товара по актуальному контракту с filling_ids/decoration_ids. */
export async function updateAdminProductWithOptions(
  id: string,
  product: CatalogProductWriteInput,
): Promise<void> {
  const { backendUrl, headers } = await getBackendContext({
    role: "admin",
    json: true,
  });

  if (!id.trim()) {
    throw new Error("Не указан товар для обновления.");
  }

  const input: CatalogProductWritePayload =
    CatalogProductWriteSchema.parse(product);

  const response = await fetch(
    `${backendUrl}/api/admin/products/${encodeURIComponent(id)}`,
    {
      method: "PUT",
      headers,
      body: JSON.stringify(input),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось обновить товар", response);
  }
}
