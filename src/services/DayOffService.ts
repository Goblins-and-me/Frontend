import {
  getBackendContext,
  getBackendRequestContext,
} from "@/lib/backendAuth";
import {
  ActionMessageResponseSchema,
  type ActionMessageResponse,
} from "@/lib/schemas/common";
import {
  DayOffApiSchema,
  DayOffListApiSchema,
  toDayOff,
} from "@/lib/schemas/daysOff";
import throwRequestError from "@/lib/throwError";
import type {
  DayOff,
  DayOffInput,
  DayOffRange,
} from "@/types/daysOff";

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

export async function fetchDaysOff(range: DayOffRange = {}): Promise<DayOff[]> {
  const { backendUrl, headers } = await getBackendRequestContext();
  const params = new URLSearchParams();

  if (range.from) params.set("from", range.from);
  if (range.to) params.set("to", range.to);

  const query = params.toString();
  const response = await fetch(
    `${backendUrl}/api/days-off${query ? `?${query}` : ""}`,
    {
      method: "GET",
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось загрузить выходные дни", response);
  }

  const parsed = DayOffListApiSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Backend вернул выходные дни в неверном формате.");
  }

  return parsed.data.map(toDayOff);
}

export async function addDayOff(input: DayOffInput): Promise<DayOff> {
  const { backendUrl, headers } = await getBackendContext({
    role: "admin",
    json: true,
  });

  // Контракт бэкенда принимает только дату. Причину не отправляем,
  // чтобы лишнее поле не привело к ошибке валидации.
  const response = await fetch(`${backendUrl}/api/admin/days-off`, {
    method: "POST",
    headers,
    body: JSON.stringify({ date: input.date }),
    cache: "no-store",
  });

  if (!response.ok) {
    throwRequestError("Не удалось добавить выходной день", response);
  }

  const parsed = DayOffApiSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Backend вернул выходной день в неверном формате.");
  }

  return toDayOff(parsed.data);
}

export async function removeDayOffById(id: string): Promise<ActionMessageResponse> {
  const dayOffId = assertId(id, "выходной день");
  const { backendUrl, headers } = await getBackendContext({ role: "admin" });

  const response = await fetch(
    `${backendUrl}/api/admin/days-off/${encodeURIComponent(dayOffId)}`,
    {
      method: "DELETE",
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось удалить выходной день", response);
  }

  return parseActionMessage(response);
}

export async function removeDayOffByDate(
  date: string,
): Promise<ActionMessageResponse> {
  const dayOffDate = assertId(date, "дата выходного дня");
  const { backendUrl, headers } = await getBackendContext({ role: "admin" });

  const response = await fetch(
    `${backendUrl}/api/admin/days-off/by-date/${encodeURIComponent(dayOffDate)}`,
    {
      method: "DELETE",
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось удалить выходной день", response);
  }

  return parseActionMessage(response);
}
