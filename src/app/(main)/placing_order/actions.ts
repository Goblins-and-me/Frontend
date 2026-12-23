"use server";

import type { z } from "zod";

import { countActiveOrdersByDate } from "@/domain/orders";
import {
  AuthError,
  ForbiddenError,
  getBackendContext,
  requireUser,
} from "@/lib/backendAuth";
import { getBackendUrl } from "@/lib/backendUrl";
import {
  CreateOrderApiRequestSchema,
  CreateOrderRequestSchema,
  CreateOrderResponseSchema,
  GroupedAdminOrdersApiResponseSchema,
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
  await requireUser();

  const adminAccessToken = process.env.BACKEND_ADMIN_ACCESS_TOKEN?.trim();
  if (!adminAccessToken) {
    throw new Error(
      "Не настроен серверный токен для загрузки занятости дат.",
    );
  }

  try {
    const response = await fetch(
      `${getBackendUrl()}/api/admin/orders?group_by=date`,
      {
        headers: {
          Accept: "application/json",
          Cookie: `access_token=${adminAccessToken}`,
        },
        cache: "no-store",
      },
    );

    if (!response.ok) {
      throw new Error(
        `Не удалось загрузить занятость дат (HTTP ${response.status}).`,
      );
    }

    const parsed = GroupedAdminOrdersApiResponseSchema.safeParse(
      await response.json(),
    );
    if (!parsed.success) {
      throw new Error("Бэкенд вернул календарь заказов в неверном формате.");
    }

    return countActiveOrdersByDate(parsed.data.grouped_orders);
  } catch (error) {
    console.error("Не удалось загрузить доступность дат.", error);
    throw error instanceof Error
      ? error
      : new Error("Не удалось загрузить доступные даты самовывоза.");
  }
}
