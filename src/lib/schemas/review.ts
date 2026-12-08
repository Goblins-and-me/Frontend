import { z } from "zod";

import { ApiIdSchema } from "@/lib/schemas/common";
import type { ProductReview } from "@/types/review";

const rating = z
  .union([z.number(), z.string().trim().min(1)])
  .transform(Number)
  .pipe(
    z
      .number()
      .int("Оценка должна быть целым числом")
      .min(1, "Оценка должна быть от 1 до 5")
      .max(5, "Оценка должна быть от 1 до 5"),
  );

const commentValue = z
  .string()
  .trim()
  .max(2000, "Комментарий слишком длинный");

const comment = commentValue.optional().default("");

export const ProductReviewApiSchema = z.object({
  id: ApiIdSchema,
  productId: ApiIdSchema,
  authorName: z.string().trim().nullish().transform((value) => value ?? ""),
  rating,
  comment: z.string().nullish().transform((value) => value ?? ""),
  createdAt: z.string().trim().min(1),
});

export const ProductReviewsApiSchema = z.object({
  reviews: z.array(ProductReviewApiSchema),
  averageRating: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((value) => {
      if (value === null || value === undefined || value === "") return null;
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : null;
    }),
  totalCount: z
    .union([z.number(), z.string().trim().min(1)])
    .optional()
    .transform((value) => {
      const parsed = value === undefined ? 0 : Number(value);
      return Number.isFinite(parsed) && parsed >= 0 ? Math.trunc(parsed) : 0;
    }),
});

export const CreateReviewInputSchema = z.object({
  rating,
  comment,
});

export const UpdateReviewInputSchema = z
  .object({
    rating: rating.optional(),
    comment: commentValue.optional(),
  })
  .refine(
    (value) => value.rating !== undefined || value.comment !== undefined,
    "Укажите новую оценку или комментарий",
  );

export type ProductReviewApi = z.infer<typeof ProductReviewApiSchema>;
export type ProductReviewsApi = z.infer<typeof ProductReviewsApiSchema>;
export type CreateReviewInput = z.input<typeof CreateReviewInputSchema>;
export type UpdateReviewInput = z.input<typeof UpdateReviewInputSchema>;

export function toProductReview(review: ProductReviewApi): ProductReview {
  return {
    id: review.id,
    productId: review.productId,
    authorName: review.authorName,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
  };
}
