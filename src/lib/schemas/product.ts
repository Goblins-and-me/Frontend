import { z } from "zod";

import type { Product } from "@/types/product";

const numeric = z
  .union([z.number(), z.string().trim().min(1)])
  .transform((value) => Number(value))
  .pipe(z.number().finite());

const stringArray = z.array(z.string().trim());

const httpsUrl = z.url().refine((value) => value.startsWith("https://"), {
  message: "Нужна ссылка HTTPS",
});

/** Ответ бэкенда для каталога: изображение может быть в images или image_url. */
export const CatalogProductApiSchema = z.object({
  id: z.union([z.string().min(1), z.number()]).transform(String),
  name: z.string().trim().min(1),
  description: z.string().trim(),
  image_url: z.string().optional(),
  images: stringArray.optional(),
  fillings: stringArray.optional(),
  decorations: stringArray.optional(),
  available_fillings: stringArray.optional(),
  available_decors: stringArray.optional(),
  minWeight: numeric.optional(),
  maxWeight: numeric.optional(),
  cake_price: numeric,
});

export type CatalogProductApi = z.infer<typeof CatalogProductApiSchema>;

/** Карточка товара дополнительно требует хотя бы одно изображение. */
export const ProductCardApiSchema = CatalogProductApiSchema.refine(
  (product) => (product.images?.length ?? 0) > 0 || Boolean(product.image_url),
  { message: "У товара нет изображения", path: ["images"] },
);

export type ProductCardApi = z.infer<typeof ProductCardApiSchema>;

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

export function toProduct(product: CatalogProductApi): Product {
  const images =
    product.images && product.images.length > 0
      ? product.images
      : product.image_url
        ? [product.image_url]
        : [];
  const minWeight = product.minWeight ?? 1;
  const maxWeight = Math.max(minWeight, product.maxWeight ?? 5);

  return {
    id: product.id,
    name: product.name,
    description: product.description,
    images,
    fillings: product.fillings ?? product.available_fillings ?? [],
    decorations: product.decorations ?? product.available_decors ?? [],
    minWeight,
    maxWeight,
    price: product.cake_price,
  };
}
