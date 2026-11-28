import type { z } from "zod";

import type { ProductCardApiSchema } from "@/lib/schemas/product";
import type { Product } from "@/types/product";

export type ProductCardApi = z.infer<typeof ProductCardApiSchema>;
export type ProductCard = Product;
