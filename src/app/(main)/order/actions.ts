"use server";

import { getBackendContext } from "@/lib/backendAuth";
import { OrdersApiResponseSchema } from "@/lib/schemas/order";
import type { UserOrder } from "@/types/order";

export async function getUserOrders(): Promise<UserOrder[]> {
  const { backendUrl, headers } = await getBackendContext();

  const response = await fetch(`${backendUrl}/api/orders/my`, {
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Не удалось загрузить заказы пользователя.");
  }

  const raw: unknown = await response.json();
  const parsed = OrdersApiResponseSchema.safeParse(raw);

  if (!parsed.success) {
    throw new Error("Backend вернул заказы в неверном формате.");
  }

  return parsed.data.orders.map((order) => ({
    id: order.id,
    title: order.product.name,
    image: order.product.image_url,
    readyAt: order.delivery_date,
    order_price: order.order_price,
    status: order.order_status,
  }));
}
