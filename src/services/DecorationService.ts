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
  DecorationApiSchema,
  DecorationListApiSchema,
  type DecorationInputPayload,
} from "@/lib/schemas/decoration";
import throwRequestError from "@/lib/throwError";
import type { Decoration } from "@/types/catalogOption";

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

export async function fetchDecorations(): Promise<Decoration[]> {
  const { backendUrl, headers } = await getBackendRequestContext();

  const response = await fetch(`${backendUrl}/api/decorations`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throwRequestError("Не удалось загрузить украшения", response);
  }

  const parsed = DecorationListApiSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Backend вернул украшения в неверном формате.");
  }

  return parsed.data.decorations.map(toCatalogOption);
}

export async function fetchDecoration(id: string): Promise<Decoration> {
  const decorationId = assertId(id, "украшение");
  const { backendUrl, headers } = await getBackendRequestContext();

  const response = await fetch(
    `${backendUrl}/api/decorations/${encodeURIComponent(decorationId)}`,
    {
      method: "GET",
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось загрузить украшение", response);
  }

  const parsed = DecorationApiSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Backend вернул украшение в неверном формате.");
  }

  return toCatalogOption(parsed.data);
}

export async function createDecoration(
  input: DecorationInputPayload,
): Promise<Decoration> {
  const { backendUrl, headers } = await getBackendContext({
    role: "admin",
    json: true,
  });

  const response = await fetch(`${backendUrl}/api/admin/decorations`, {
    method: "POST",
    headers,
    body: JSON.stringify(input),
    cache: "no-store",
  });

  if (!response.ok) {
    throwRequestError("Не удалось создать украшение", response);
  }

  const raw: unknown = await response.json();
  const candidate =
    raw && typeof raw === "object" && "decoration" in raw
      ? raw.decoration
      : raw;

  const parsed = DecorationApiSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new Error("Backend вернул созданное украшение в неверном формате.");
  }

  return toCatalogOption(parsed.data);
}

export async function updateDecoration(
  id: string,
  input: DecorationInputPayload,
): Promise<ActionMessageResponse> {
  const decorationId = assertId(id, "украшение");
  const { backendUrl, headers } = await getBackendContext({
    role: "admin",
    json: true,
  });

  const response = await fetch(
    `${backendUrl}/api/admin/decorations/${encodeURIComponent(decorationId)}`,
    {
      method: "PUT",
      headers,
      body: JSON.stringify(input),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось обновить украшение", response);
  }

  return parseActionMessage(response);
}

export async function deleteDecoration(
  id: string,
): Promise<ActionMessageResponse> {
  const decorationId = assertId(id, "украшение");
  const { backendUrl, headers } = await getBackendContext({ role: "admin" });

  const response = await fetch(
    `${backendUrl}/api/admin/decorations/${encodeURIComponent(decorationId)}`,
    {
      method: "DELETE",
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось удалить украшение", response);
  }

  return parseActionMessage(response);
}
