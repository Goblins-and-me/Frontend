import { z } from "zod";

import {
  CatalogOptionApiSchema,
  CatalogOptionInputSchema,
} from "@/lib/schemas/catalogOption";

export const DecorationApiSchema = CatalogOptionApiSchema;

export const DecorationListApiSchema = z.object({
  decorations: z.array(DecorationApiSchema),
});

export const DecorationInputSchema = CatalogOptionInputSchema;

export const CreatedDecorationApiSchema = z.object({
  status: z.string().trim().optional().default("CREATED"),
  decoration: DecorationApiSchema,
});

export type DecorationApi = z.infer<typeof DecorationApiSchema>;
export type DecorationInputPayload = z.output<typeof DecorationInputSchema>;
