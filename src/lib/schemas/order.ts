import { z } from "zod";

const numeric = z
  .union([z.number(), z.string().trim().min(1)])
  .transform((value) => Number(value))
  .pipe(z.number().finite());

const id = z.union([z.string().min(1), z.number()]).transform(String);

const orderProductSchema = z.object({
  id,
  name: z.string().trim().min(1),
  image_url: z.string(),
});

const serverOrderSchema = z.object({
  id,
  delivery_date: z.string(),
  product: orderProductSchema,
  filling: z.string().optional().default(""),
  decor: z.string().optional().default(""),
  weight: z.string().optional().default(""),
  order_price: numeric,
  order_status: z.string().min(1),
});

export const OrdersApiResponseSchema = z.object({
  orders: z.array(serverOrderSchema),
});

const adminCalendarOrderSchema = z.object({
  id,
  order_status: z.string(),
  customer_name: z.string(),
  customer_phone: z.string(),
  product_name: z.string(),
  filling: z.string(),
  decor: z.string(),
  weight: z.string(),
  order_price: z.union([z.string(), z.number()]).transform(String),
});

export const GroupedAdminOrdersApiResponseSchema = z.object({
  grouped_orders: z.record(z.string(), z.array(adminCalendarOrderSchema)),
});

export const OrderStatusUpdateResponseSchema = z.object({
  status: z.string(),
  order_id: id,
  new_status: z.string(),
});

export const KnownOrderStatusSchema = z.enum([
  "preparing",
  "ready",
  "completed",
  "cancelled",
]);

const deliveryDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Выберите корректную дату")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00`);
    return !Number.isNaN(parsed.getTime()) && dateKey(parsed) === value;
  }, "Выберите существующую дату")
  .refine((value) => {
    const today = dateKey(new Date());
    return value >= today;
  }, "Нельзя заказать торт на прошедшую дату");

function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Граница клиент → Server Action: всё, что уходит в POST /api/orders. */
export const CreateOrderRequestSchema = z.object({
  delivery_date: deliveryDate,
  product_id: id,
  customer_name: z
    .string()
    .trim()
    .min(1, "Укажите ваше имя")
    .max(100, "Имя слишком длинное"),
  customer_phone: z
    .string()
    .trim()
    .min(5, "Укажите номер телефона")
    .max(30, "Номер телефона слишком длинный"),
  filling: z.string().trim().max(200, "Слишком длинная начинка"),
  decor: z.string().trim().max(500, "Слишком длинный декор"),
  weight: numeric.pipe(z.number().positive("Укажите вес торта")),
});

export type CreateOrderRequest = z.input<typeof CreateOrderRequestSchema>;

const stringValue = z
  .union([z.string(), z.number()])
  .transform(String);

export const CreateOrderResponseSchema = z.object({
  status: z.enum(["success", "error"]).optional().default("success"),
  message: z.string().optional().default("Заказ создан"),
  error_code: z.string().optional(),
  order: z
    .object({
      id,
      delivery_date: z.string(),
      product_name: z.string(),
      filling: stringValue,
      decor: stringValue,
      weight: stringValue,
      order_price: stringValue,
      order_status: z.string().optional(),
    })
    .optional(),
});

const occupancyRecord = z.record(z.string(), z.number().int().nonnegative());

/**
 * Ответ публичного API доступности. Поддерживаем несколько «форм» ответа,
 * чтобы адаптер не ломался при небольшом изменении контракта бэкенда.
 */
export const OrderAvailabilitySchema = z.union([
  z.object({ dates: occupancyRecord }).transform((value) => value.dates),
  z.object({ occupancy: occupancyRecord }).transform((value) => value.occupancy),
  z
    .object({
      availability: z.array(
        z.object({
          date: z.string(),
          orders: z.number().int().nonnegative().optional(),
          count: z.number().int().nonnegative().optional(),
          occupied: z.number().int().nonnegative().optional(),
        }),
      ),
    })
    .transform((value) =>
      Object.fromEntries(
        value.availability.map((item) => [
          item.date,
          item.orders ?? item.count ?? item.occupied ?? 0,
        ]),
      ),
    ),
  occupancyRecord,
]);
