import { z } from "zod";

import { ApiIdSchema, IsoDateSchema } from "@/lib/schemas/common";
import type { DayOff } from "@/types/daysOff";

export const DayOffApiSchema = z.object({
  id: ApiIdSchema,
  date: IsoDateSchema,
  reason: z.string().trim().nullish().transform((value) => value ?? ""),
});

export const DayOffListApiSchema = z.array(DayOffApiSchema);

export const DayOffInputSchema = z.object({
  date: IsoDateSchema,
  reason: z
    .string()
    .trim()
    .max(255, "Причина слишком длинная")
    .optional()
    .default(""),
});

export const DayOffRangeSchema = z
  .object({
    from: IsoDateSchema.optional(),
    to: IsoDateSchema.optional(),
  })
  .refine(
    (value) => !value.from || !value.to || value.from <= value.to,
    "Дата начала не может быть позже даты окончания",
  );

export type DayOffApi = z.infer<typeof DayOffApiSchema>;
export type DayOffInput = z.input<typeof DayOffInputSchema>;
export type DayOffRangeInput = z.input<typeof DayOffRangeSchema>;

export function toDayOff(dayOff: DayOffApi): DayOff {
  return {
    id: dayOff.id,
    date: dayOff.date,
    reason: dayOff.reason,
  };
}

export function toDaysOffByDate(daysOff: DayOff[]): Record<string, DayOff> {
  return Object.fromEntries(daysOff.map((dayOff) => [dayOff.date, dayOff]));
}
