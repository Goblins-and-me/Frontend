import { getBackendContext, getBackendRequestContext } from "@/lib/backendAuth";
import {
  ActionMessageResponseSchema,
  type ActionMessageResponse,
} from "@/lib/schemas/common";
import {
  ProductReviewApiSchema,
  ProductReviewsApiSchema,
  toProductReview,
} from "@/lib/schemas/review";
import throwRequestError from "@/lib/throwError";
import type {
  CreateReviewInput,
  ProductReview,
  ProductReviews,
  UpdateReviewInput,
} from "@/types/review";

function reviewPath(productId: string, reviewId?: string): string {
  const product = encodeURIComponent(productId.trim());
  return reviewId
    ? `/api/products/${product}/reviews/${encodeURIComponent(reviewId.trim())}`
    : `/api/products/${product}/reviews`;
}

function assertId(value: string, label: string): string {
  const id = value.trim();
  if (!id) {
    throw new Error(`Не указан ${label}.`);
  }
  return id;
}

async function parseActionMessage(response: Response): Promise<ActionMessageResponse> {
  const parsed = ActionMessageResponseSchema.safeParse(
    await response.json().catch(() => null),
  );

  return parsed.success
    ? parsed.data
    : { status: "success", message: "Готово" };
}

/** Показывает сообщение бэкенда, если оно есть, иначе — HTTP-код. */
async function throwResponseError(
  action: string,
  response: Response,
): Promise<never> {
  const raw: unknown = await response.json().catch(() => null);
  const message =
    raw && typeof raw === "object" && "message" in raw
      ? (raw as { message?: unknown }).message
      : null;

  throw new Error(
    typeof message === "string" && message.trim()
      ? message
      : `${action} (HTTP ${response.status})`,
  );
}

export async function fetchProductReviews(
  productId: string,
): Promise<ProductReviews> {
  const id = assertId(productId, "товар");
  const { backendUrl, headers } = await getBackendRequestContext();

  const response = await fetch(`${backendUrl}${reviewPath(id)}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    throwRequestError("Не удалось загрузить отзывы", response);
  }

  const parsed = ProductReviewsApiSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Backend вернул отзывы в неверном формате.");
  }

  return {
    reviews: parsed.data.reviews.map(toProductReview),
    averageRating: parsed.data.averageRating,
    totalCount: parsed.data.totalCount,
  };
}

export async function createProductReview(
  productId: string,
  input: CreateReviewInput,
): Promise<ProductReview> {
  const id = assertId(productId, "товар");
  const { backendUrl, headers } = await getBackendContext({ json: true });

  const response = await fetch(`${backendUrl}${reviewPath(id)}`, {
    method: "POST",
    headers,
    body: JSON.stringify(input),
    cache: "no-store",
  });

  if (!response.ok) {
    await throwResponseError("Не удалось создать отзыв", response);
  }

  const parsed = ProductReviewApiSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Backend вернул созданный отзыв в неверном формате.");
  }

  return toProductReview(parsed.data);
}

export async function updateProductReview(
  productId: string,
  reviewId: string,
  input: UpdateReviewInput,
): Promise<ProductReview> {
  const id = assertId(productId, "товар");
  const review = assertId(reviewId, "отзыв");
  const { backendUrl, headers } = await getBackendContext({ json: true });

  const response = await fetch(`${backendUrl}${reviewPath(id, review)}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(input),
    cache: "no-store",
  });

  if (!response.ok) {
    await throwResponseError("Не удалось обновить отзыв", response);
  }

  const parsed = ProductReviewApiSchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new Error("Backend вернул обновлённый отзыв в неверном формате.");
  }

  return toProductReview(parsed.data);
}

export async function deleteProductReview(
  productId: string,
  reviewId: string,
): Promise<ActionMessageResponse> {
  const id = assertId(productId, "товар");
  const review = assertId(reviewId, "отзыв");
  const { backendUrl, headers } = await getBackendContext();

  const response = await fetch(`${backendUrl}${reviewPath(id, review)}`, {
    method: "DELETE",
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    await throwResponseError("Не удалось удалить отзыв", response);
  }

  return parseActionMessage(response);
}
