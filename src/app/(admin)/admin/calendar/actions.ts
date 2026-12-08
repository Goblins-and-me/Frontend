"use server";

import { fetchAdminOrdersGroupedByDate } from "@/services/AdminOrderService";

export async function loadAdminOrdersGroupedByDate() {
  return fetchAdminOrdersGroupedByDate();
}
