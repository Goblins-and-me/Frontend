"use server";

import {
  CreateReviewInputSchema,
  UpdateReviewInputSchema,
} from "@/lib/schemas/review";
import {
  createProductReview as createProductReviewRequest,
  deleteProductReview as deleteProductReviewRequest,
  fetchProductReviews,
  updateProductReview as updateProductReviewRequest,
} from "@/services/ProductReviewService";
import type {
  CreateReviewInput,
  UpdateReviewInput,
} from "@/types/review";

export async function loadProductReviews(productId: string) {
  if (!productId.trim()) {
    throw new Error("Не указан товар.");
  }

  return fetchProductReviews(productId);
}

export async function createProductReview(
  productId: string,
  input: CreateReviewInput,
) {
  if (!productId.trim()) {
    throw new Error("Не указан товар.");
  }

  const parsed = CreateReviewInputSchema.parse(input);
  return createProductReviewRequest(productId, parsed);
}

export async function updateProductReview(
  productId: string,
  reviewId: string,
  input: UpdateReviewInput,
) {
  if (!productId.trim() || !reviewId.trim()) {
    throw new Error("Не указан товар или отзыв.");
  }

  const parsed = UpdateReviewInputSchema.parse(input);
  return updateProductReviewRequest(productId, reviewId, parsed);
}

export async function deleteProductReview(
  productId: string,
  reviewId: string,
) {
  if (!productId.trim() || !reviewId.trim()) {
    throw new Error("Не указан товар или отзыв.");
  }

  return deleteProductReviewRequest(productId, reviewId);
}
