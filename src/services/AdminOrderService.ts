import { getBackendContext } from "@/lib/backendAuth";
import {
  AdminOrdersApiResponseSchema,
  GroupedAdminOrdersApiResponseSchema,
  OrderStatusUpdateResponseSchema,
} from "@/lib/schemas/order";
import {
  type AdminOrder,
  type AdminOrdersByDate,
  type KnownOrderStatus,
  type OrderStatusUpdateResponse,
} from "@/types/order";

function throwRequestError(action: string, response: Response): never {
  throw new Error(`${action} (HTTP ${response.status})`);
}

export async function fetchUsersOrders(): Promise<AdminOrder[]> {
  const { backendUrl, headers } = await getBackendContext({ role: "admin" });

  const response = await fetch(`${backendUrl}/api/admin/orders`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throwRequestError("Не удалось загрузить заказы", response);
  }

  const parsed = AdminOrdersApiResponseSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Backend вернул заказы в неверном формате.");
  }

  return parsed.data.orders.map((order) => ({
    id: order.id,
    title: order.product_name,
    image: "",
    readyAt: order.delivery_date,
    order_price: order.order_price,
    status: order.order_status,
    customer: order.customer,
    filling: order.filling,
    decor: order.decor,
    weight: order.weight,
  }));
}

export async function fetchAdminOrdersGroupedByDate(): Promise<AdminOrdersByDate> {
  const { backendUrl, headers } = await getBackendContext({ role: "admin" });

  const response = await fetch(
    `${backendUrl}/api/admin/orders?group_by=date`,
    {
      method: "GET",
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось загрузить заказы календаря", response);
  }

  const parsed = GroupedAdminOrdersApiResponseSchema.safeParse(
    await response.json(),
  );
  if (!parsed.success) {
    throw new Error("Backend вернул календарь заказов в неверном формате.");
  }

  return parsed.data.grouped_orders;
}

export async function updateOrderStatus(
  orderId: string,
  status: KnownOrderStatus,
): Promise<OrderStatusUpdateResponse> {
  const { backendUrl, headers } = await getBackendContext({
    role: "admin",
    json: true,
  });

  const response = await fetch(
    `${backendUrl}/api/admin/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({ order_status: status }),
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось обновить статус заказа", response);
  }

  const parsed = OrderStatusUpdateResponseSchema.safeParse(
    await response.json(),
  );
  if (!parsed.success) {
    throw new Error("Backend вернул неверный ответ при смене статуса.");
  }

  return parsed.data;
}

export async function deleteOrder(orderId: string): Promise<void> {
  const { backendUrl, headers } = await getBackendContext({ role: "admin" });

  const response = await fetch(
    `${backendUrl}/api/admin/orders/${encodeURIComponent(orderId)}`,
    {
      method: "DELETE",
      headers,
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throwRequestError("Не удалось удалить заказ", response);
  }
}
