import {
  getBackendContext,
  getBackendRequestContext,
} from "@/lib/backendAuth";
import {
  ActionMessageResponseSchema,
  type ActionMessageResponse,
} from "@/lib/schemas/common";
import { toCatalogOption } from "@/lib/schemas/catalogOption";
import {
  FillingApiSchema,
  FillingListApiSchema,
  type FillingInputPayload,
} from "@/lib/schemas/filling";
import throwRequestError from "@/lib/throwError";
import type { Filling } from "@/types/catalogOption";

function assertId(value: string, label: string): string {
  const id = value.trim();
  if (!id) {
    throw new Error(`Не указан ${label}.`);
  }
  return id;
}

async function parseActionMessage(response: Response): Promise<ActionMessageResponse> {
  const parsed = ActionMessageResponseSchema.safeParse(
    await response.json().catch(() => null),
  );

  return parsed.success
    ? parsed.data
    : { status: "success", message: "Готово" };
}

export async function fetchFillings(): Promise<Filling[]> {
  const { backendUrl, headers } = await getBackendRequestContext();

  const response = await fetch(`${backendUrl}/api/fillings`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throwRequestError("Не удалось загрузить начинки", response);
  }

  const parsed = FillingListApiSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Backend вернул начинки в неверном формате.");
  }

  return parsed.data.fillings.map(toCatalogOption);
}

export async function fetchFilling(id: string): Promise<Filling> {
  const fillingId = assertId(id, "начинка");
  const { backendUrl, headers } = await getBackendRequestContext();

  const response = await fetch(
    `${backendUrl}/api/fillings/${encodeURIComponent(fillingId)}`,
    {
      method: "GET",
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось загрузить начинку", response);
  }

  const parsed = FillingApiSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Backend вернул начинку в неверном формате.");
  }

  return toCatalogOption(parsed.data);
}

export async function createFilling(
  input: FillingInputPayload,
): Promise<Filling> {
  const { backendUrl, headers } = await getBackendContext({
    role: "admin",
    json: true,
  });

  const response = await fetch(`${backendUrl}/api/admin/fillings`, {
    method: "POST",
    headers,
    body: JSON.stringify(input),
    cache: "no-store",
  });

  if (!response.ok) {
    throwRequestError("Не удалось создать начинку", response);
  }

  const raw: unknown = await response.json();
  const candidate =
    raw && typeof raw === "object" && "filling" in raw ? raw.filling : raw;

  const parsed = FillingApiSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new Error("Backend вернул созданную начинку в неверном формате.");
  }

  return toCatalogOption(parsed.data);
}

export async function updateFilling(
  id: string,
  input: FillingInputPayload,
): Promise<ActionMessageResponse> {
  const fillingId = assertId(id, "начинка");
  const { backendUrl, headers } = await getBackendContext({
    role: "admin",
    json: true,
  });

  const response = await fetch(
    `${backendUrl}/api/admin/fillings/${encodeURIComponent(fillingId)}`,
    {
      method: "PUT",
      headers,
      body: JSON.stringify(input),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось обновить начинку", response);
  }

  return parseActionMessage(response);
}

export async function deleteFilling(
  id: string,
): Promise<ActionMessageResponse> {
  const fillingId = assertId(id, "начинка");
  const { backendUrl, headers } = await getBackendContext({ role: "admin" });

  const response = await fetch(
    `${backendUrl}/api/admin/fillings/${encodeURIComponent(fillingId)}`,
    {
      method: "DELETE",
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось удалить начинку", response);
  }

  return parseActionMessage(response);
}
