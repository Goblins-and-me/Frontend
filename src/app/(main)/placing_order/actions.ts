"use server";

import type { z } from "zod";

import {
  AuthError,
  ForbiddenError,
  getBackendContext,
} from "@/lib/backendAuth";
import {
  CreateOrderApiRequestSchema,
  CreateOrderRequestSchema,
  CreateOrderResponseSchema,
  OrderAvailabilitySchema,
  type CreateOrderApiRequest,
  type CreateOrderRequest,
} from "@/lib/schemas/order";

export type CreateOrderResult = {
  success: boolean;
  message: string;
  errorCode?: string;
  order?: z.infer<typeof CreateOrderResponseSchema>["order"];
};

function getErrorMessage(error: unknown): string {
  if (error instanceof AuthError || error instanceof ForbiddenError) {
    return error.message;
  }

  return "Сервер временно недоступен. Попробуйте ещё раз.";
}

async function submitOrder(payload: unknown): Promise<CreateOrderResult> {
  try {
    // Сессия, роль и backend-заголовки — через единый DAL.
    const { backendUrl, headers } = await getBackendContext({ json: true });

    const response = await fetch(`${backendUrl}/api/orders`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    const raw: unknown = await response.json().catch(() => null);
    const parsed = CreateOrderResponseSchema.safeParse(raw);

    if (!parsed.success) {
      return {
        success: false,
        message: "Бэкенд вернул неверный ответ при создании заказа.",
      };
    }

    if (!response.ok || parsed.data.status === "error") {
      return {
        success: false,
        message: parsed.data.message || `Ошибка сервера (${response.status})`,
        errorCode: parsed.data.error_code,
      };
    }

    return {
      success: true,
      message: parsed.data.message,
      order: parsed.data.order,
    };
  } catch (error) {
    console.error("Не удалось создать заказ.", error);
    return { success: false, message: getErrorMessage(error) };
  }
}

/** Легаси-контракт текущей формы (начинка и декор строками). */
export async function createOrder(
  payload: CreateOrderRequest,
): Promise<CreateOrderResult> {
  // Валидация границы: клиентский ввод не считается доверенным.
  const input = CreateOrderRequestSchema.safeParse(payload);

  if (!input.success) {
    return {
      success: false,
      message: input.error.issues[0]?.message ?? "Проверьте данные заказа.",
    };
  }

  return submitOrder(input.data);
}

/** Актуальный контракт POST /api/orders: начинка и декор по ID. */
export async function createOrderWithOptions(
  payload: CreateOrderApiRequest,
): Promise<CreateOrderResult> {
  const input = CreateOrderApiRequestSchema.safeParse(payload);

  if (!input.success) {
    return {
      success: false,
      message: input.error.issues[0]?.message ?? "Проверьте данные заказа.",
    };
  }

  return submitOrder(input.data);
}

export async function getPickupAvailability(): Promise<Record<string, number>> {
  // Путь настраивается переменной окружения; по умолчанию публичный API доступности.
  const configuredPath = process.env.BACKEND_AVAILABILITY_PATH;
  const path =
    configuredPath?.startsWith("/") && !configuredPath.startsWith("//")
      ? configuredPath
      : "/api/orders/availability";

  try {
    const { backendUrl, headers } = await getBackendContext();

    const response = await fetch(`${backendUrl}${path}`, {
      headers,
      cache: "no-store",
    });

    if (response.status === 401 || response.status === 403) {
      // Гость всё равно не сможет отправить заказ — показываем пустую занятость.
      return {};
    }

    if (response.status === 404 || response.status === 405) {
      // В текущей версии бэкенда публичного эндпоинта занятости нет.
      // Выходные дни приходят отдельно, поэтому календарь остаётся рабочим.
      return {};
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const parsed = OrderAvailabilitySchema.safeParse(await response.json());
    if (!parsed.success) {
      throw new Error("Неверный формат ответа доступности дат.");
    }

    return parsed.data;
  } catch (error) {
    console.error("Не удалось загрузить доступность дат.", error);
    throw new Error(
      "Не удалось загрузить доступные даты самовывоза. Попробуйте ещё раз.",
    );
  }
}
