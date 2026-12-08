import { z } from "zod";

import { ApiIdSchema, ApiNumericSchema } from "@/lib/schemas/common";
import type { CatalogOption } from "@/types/catalogOption";

export const CatalogOptionApiSchema = z.object({
  id: ApiIdSchema,
  name: z.string().trim().min(1),
  description: z.string().trim().nullish().transform((value) => value ?? ""),
  price: ApiNumericSchema,
});

export const CatalogOptionInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Укажите название")
    .max(100, "Название слишком длинное"),
  description: z
    .string()
    .trim()
    .max(2000, "Описание слишком длинное")
    .optional()
    .default(""),
  price: ApiNumericSchema.pipe(z.number().nonnegative("Цена не может быть отрицательной")),
});

export type CatalogOptionApi = z.infer<typeof CatalogOptionApiSchema>;
export type CatalogOptionInputPayload = z.output<typeof CatalogOptionInputSchema>;

export function toCatalogOption(option: CatalogOptionApi): CatalogOption {
  return {
    id: option.id,
    name: option.name,
    description: option.description,
    price: option.price,
  };
}
