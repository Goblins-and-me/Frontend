import { z } from "zod";

/** ID, который бэкенд может вернуть числом или строкой. */
export const ApiIdSchema = z
  .union([z.string().trim().min(1), z.number()])
  .transform(String);

/** ID для тела запроса: на бэкенд уходит числом. */
export const ApiNumericIdSchema = z
  .union([
    z.number().int().positive(),
    z
      .string()
      .trim()
      .regex(/^\d+$/, "ID должен быть положительным числом"),
  ])
  .transform(Number)
  .pipe(z.number().int().positive());

/** Число, которое бэкенд может вернуть числом или строкой (BigDecimal). */
export const ApiNumericSchema = z
  .union([z.number(), z.string().trim().min(1)])
  .transform(Number)
  .pipe(z.number().finite());

export const IsoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Дата должна быть в формате YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00`);
    return !Number.isNaN(date.getTime());
  }, "Укажите существующую дату");

export const ActionMessageResponseSchema = z.object({
  status: z.string().trim().optional().default("success"),
  message: z.string().trim().optional().default("Готово"),
});

export type ActionMessageResponse = z.infer<
  typeof ActionMessageResponseSchema
>;
