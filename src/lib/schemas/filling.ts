import { z } from "zod";

import {
  CatalogOptionApiSchema,
  CatalogOptionInputSchema,
} from "@/lib/schemas/catalogOption";

export const FillingApiSchema = CatalogOptionApiSchema;

export const FillingListApiSchema = z.object({
  fillings: z.array(FillingApiSchema),
});

export const FillingInputSchema = CatalogOptionInputSchema;

export const CreatedFillingApiSchema = z.object({
  status: z.string().trim().optional().default("CREATED"),
  filling: FillingApiSchema,
});

export type FillingApi = z.infer<typeof FillingApiSchema>;
export type FillingInputPayload = z.output<typeof FillingInputSchema>;
