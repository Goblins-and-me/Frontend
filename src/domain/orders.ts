/** Максимальное число активных заказов на одну дату (как на бэкенде). */
export const DAILY_ORDER_CAPACITY = 3;

export function countActiveOrdersByDate(
  groupedOrders: Record<string, readonly { order_status: string }[]>,
): Record<string, number> {
  return Object.fromEntries(
    Object.entries(groupedOrders).map(([date, orders]) => [
      date,
      orders.filter(
        ({ order_status }) =>
          !["cancelled", "canceled"].includes(
            order_status.trim().toLowerCase(),
          ),
      ).length,
    ]),
  );
}
