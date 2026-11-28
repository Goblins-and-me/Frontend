import type { z } from "zod";

import type { AdminProductInputSchema } from "@/lib/schemas/product";
import type { Product } from "@/types/product";

export type AdminProductApi = Product;
export type AdminProductCreateRequest = z.input<typeof AdminProductInputSchema>;
export type AdminProductUpdateRequest = AdminProductCreateRequest;
