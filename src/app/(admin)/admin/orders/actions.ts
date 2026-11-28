"use server";

import { KnownOrderStatusSchema } from "@/lib/schemas/order";
import {
  deleteOrder as deleteOrderRequest,
  fetchUsersOrders,
  updateOrderStatus as updateOrderStatusRequest,
} from "@/services/AdminOrderService";

export async function loadAdminOrders() {
  return fetchUsersOrders();
}

export async function changeAdminOrderStatus(orderId: string, status: string) {
  const parsedStatus = KnownOrderStatusSchema.safeParse(status);

  if (!orderId.trim() || !parsedStatus.success) {
    throw new Error("Некорректный заказ или статус.");
  }

  return updateOrderStatusRequest(orderId, parsedStatus.data);
}

export async function removeAdminOrder(orderId: string) {
  if (!orderId.trim()) {
    throw new Error("Не указан номер заказа.");
  }

  await deleteOrderRequest(orderId);
}
