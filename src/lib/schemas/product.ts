import { z } from "zod";

import {
  CatalogOptionApiSchema,
  type CatalogOptionApi,
} from "@/lib/schemas/catalogOption";
import { ApiNumericIdSchema } from "@/lib/schemas/common";
import type { Product, ProductOption } from "@/types/product";

const numeric = z
  .union([z.number(), z.string().trim().min(1)])
  .transform((value) => Number(value))
  .pipe(z.number().finite());

const stringArray = z.array(z.string().trim());

const httpsUrl = z.url().refine((value) => value.startsWith("https://"), {
  message: "Нужна ссылка HTTPS",
});

const catalogOptionList = z
  .array(z.union([CatalogOptionApiSchema, z.string().trim().min(1)]))
  .nullish()
  .transform((value) => value ?? undefined);

type CatalogOptionListApi = Array<string | CatalogOptionApi>;

/** Ответ бэкенда для каталога: изображение может быть в images или image_url. */
export const CatalogProductApiSchema = z.object({
  id: z.union([z.string().min(1), z.number()]).transform(String),
  name: z.string().trim().min(1),
  description: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value ?? ""),
  image_url: z
    .string()
    .nullish()
    .transform((value) => value ?? undefined),
  images: stringArray.nullish().transform((value) => value ?? undefined),
  fillings: stringArray.nullish().transform((value) => value ?? undefined),
  decorations: stringArray.nullish().transform((value) => value ?? undefined),
  available_fillings: catalogOptionList,
  available_decors: catalogOptionList,
  minWeight: numeric.nullish().transform((value) => value ?? undefined),
  maxWeight: numeric.nullish().transform((value) => value ?? undefined),
  cake_price: numeric,
});

export type CatalogProductApi = z.infer<typeof CatalogProductApiSchema>;

/** Карточка товара дополнительно требует хотя бы одно изображение. */
export const ProductCardApiSchema = CatalogProductApiSchema.refine(
  (product) => (product.images?.length ?? 0) > 0 || Boolean(product.image_url),
  { message: "У товара нет изображения", path: ["images"] },
);

export type ProductCardApi = z.infer<typeof ProductCardApiSchema>;

/**
 * Легаси-контракт формы товара (названия начинок и декора строками).
 * Оставлен для текущего UI; новый контракт — CatalogProductWriteSchema.
 */
export const AdminProductInputSchema = z
  .object({
    name: z.string().trim().min(1, "Укажите название товара").max(100),
    images: z
      .array(httpsUrl)
      .min(1, "Добавьте хотя бы одно фото товара")
      .max(10, "Максимум 10 фотографий"),
    description: z.string().trim().max(2000),
    fillings: stringArray.max(20),
    decorations: stringArray.max(20),
    minWeight: numeric.pipe(z.number().positive()),
    maxWeight: numeric.pipe(z.number().positive()),
    cake_price: numeric.pipe(z.number().nonnegative()),
  })
  .refine((value) => value.maxWeight >= value.minWeight, {
    message: "Максимальный вес должен быть не меньше минимального",
    path: ["maxWeight"],
  });

export type AdminProductInput = z.infer<typeof AdminProductInputSchema>;
/** Тип данных, которые приходят из формы до трансформаций Zod. */
export type AdminProductRequest = z.input<typeof AdminProductInputSchema>;

/** Актуальный контракт бэкенда: начинки и декор передаются по ID. */
export const CatalogProductWriteSchema = z
  .object({
    name: z.string().trim().min(1, "Укажите название товара").max(100),
    images: z
      .array(httpsUrl)
      .min(1, "Добавьте хотя бы одно фото товара")
      .max(10, "Максимум 10 фотографий"),
    description: z.string().trim().max(2000),
    filling_ids: z.array(ApiNumericIdSchema).max(50).default([]),
    decoration_ids: z.array(ApiNumericIdSchema).max(50).default([]),
    minWeight: numeric.pipe(z.number().positive()),
    maxWeight: numeric.pipe(z.number().positive()),
    cake_price: numeric.pipe(z.number().positive("Цена должна быть больше нуля")),
  })
  .refine((value) => value.maxWeight >= value.minWeight, {
    message: "Максимальный вес должен быть не меньше минимального",
    path: ["maxWeight"],
  });

export type CatalogProductWriteInput = z.input<
  typeof CatalogProductWriteSchema
>;
export type CatalogProductWritePayload = z.output<
  typeof CatalogProductWriteSchema
>;

function toProductOptions(
  options: CatalogOptionListApi | undefined,
): ProductOption[] {
  return (options ?? []).map((option) =>
    typeof option === "string"
      ? { id: "", name: option, description: "", price: 0 }
      : {
          id: option.id,
          name: option.name,
          description: option.description,
          price: option.price,
        },
  );
}

export function toProduct(product: CatalogProductApi): Product {
  const images =
    product.images && product.images.length > 0
      ? product.images
      : product.image_url
        ? [product.image_url]
        : [];
  const minWeight = product.minWeight ?? 1;
  const maxWeight = Math.max(minWeight, product.maxWeight ?? 5);
  const fillingOptions = toProductOptions(product.available_fillings);
  const decorationOptions = toProductOptions(product.available_decors);

  return {
    id: product.id,
    name: product.name,
    description: product.description,
    images,
    fillings:
      fillingOptions.length > 0
        ? fillingOptions.map((option) => option.name)
        : (product.fillings ?? []),
    decorations:
      decorationOptions.length > 0
        ? decorationOptions.map((option) => option.name)
        : (product.decorations ?? []),
    fillingOptions,
    decorationOptions,
    minWeight,
    maxWeight,
    price: product.cake_price,
  };
}
