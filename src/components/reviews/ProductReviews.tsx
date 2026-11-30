"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MessageSquare, Pencil, Star, Trash2 } from "lucide-react";

import {
  createProductReview,
  deleteProductReview,
  loadProductReviews,
  updateProductReview,
} from "@/app/actions/reviews";
import { getCurrentUser, type CurrentUser } from "@/app/actions/session";
import type {
  ProductReview,
  ProductReviews as ProductReviewsData,
} from "@/types/review";

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatReviewDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
}

function Stars({
  value,
  className = "size-4",
}: {
  value: number;
  className?: string;
}) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          className={`${className} ${
            index < Math.round(value)
              ? "fill-amber-400 text-amber-400"
              : "text-brand-border"
          }`}
        />
      ))}
    </span>
  );
}

function RatingInput({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Оценка">
      {Array.from({ length: 5 }, (_, index) => {
        const rating = index + 1;
        const isActive = rating <= value;

        return (
          <button
            key={rating}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={`Оценка ${rating} из 5`}
            disabled={disabled}
            onClick={() => onChange(rating)}
            className="grid size-8 place-items-center rounded-lg transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Star
              className={`size-5 ${
                isActive
                  ? "fill-amber-400 text-amber-400"
                  : "text-brand-border"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}

export default function ProductReviews({ productId }: { productId: string }) {
  const [data, setData] = useState<ProductReviewsData | null>(null);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isUserLoaded, setIsUserLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    getCurrentUser()
      .then((currentUser) => {
        if (isCurrent) setUser(currentUser);
      })
      .catch((error: unknown) => {
        console.error("Не удалось загрузить пользователя.", error);
      })
      .finally(() => {
        if (isCurrent) setIsUserLoaded(true);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    let isCurrent = true;

    loadProductReviews(productId)
      .then((reviews) => {
        if (!isCurrent) return;
        setData(reviews);
        setLoadError("");
      })
      .catch((error: unknown) => {
        console.error("Не удалось загрузить отзывы.", error);
        if (isCurrent) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Не удалось загрузить отзывы.",
          );
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [productId, reloadKey]);

  const myReview: ProductReview | undefined = user
    ? data?.reviews.find((review) => review.authorName === user.name)
    : undefined;

  const isAdmin = Boolean(user?.isAdmin);
  const canCreate = isUserLoaded && Boolean(user) && !myReview && !isEditorOpen;

  function reload() {
    setReloadKey((key) => key + 1);
  }

  function openCreate() {
    setEditingReviewId(null);
    setRating(5);
    setComment("");
    setFormError("");
    setIsEditorOpen(true);
  }

  function openEdit(review: ProductReview) {
    setEditingReviewId(review.id);
    setRating(review.rating);
    setComment(review.comment);
    setFormError("");
    setIsEditorOpen(true);
  }

  function closeEditor() {
    setEditingReviewId(null);
    setRating(5);
    setComment("");
    setFormError("");
    setIsEditorOpen(false);
  }

  async function handleSubmit() {
    if (!user) return;

    if (rating < 1 || rating > 5) {
      setFormError("Поставьте оценку от 1 до 5.");
      return;
    }

    setIsSubmitting(true);
    setFormError("");

    try {
      if (editingReviewId) {
        await updateProductReview(productId, editingReviewId, {
          rating,
          comment,
        });
      } else {
        await createProductReview(productId, { rating, comment });
      }

      closeEditor();
      reload();
    } catch (error) {
      console.error("Не удалось сохранить отзыв.", error);
      setFormError(
        error instanceof Error ? error.message : "Не удалось сохранить отзыв.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(review: ProductReview) {
    if (!window.confirm("Удалить этот отзыв?")) return;

    setDeletingId(review.id);
    setFormError("");

    try {
      await deleteProductReview(productId, review.id);
      if (editingReviewId === review.id) closeEditor();
      reload();
    } catch (error) {
      console.error("Не удалось удалить отзыв.", error);
      setFormError(
        error instanceof Error ? error.message : "Не удалось удалить отзыв.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  const averageRating = data?.averageRating ?? null;
  const totalCount = data?.totalCount ?? data?.reviews.length ?? 0;
  const reviews = data?.reviews ?? [];
  const loginHref = `/login?callbackUrl=${encodeURIComponent(
    `/product_card/${productId}`,
  )}`;

  return (
    <section
      aria-labelledby="reviews-title"
      className="mt-8 border-t border-neutral-100 pt-7 lg:mt-10 lg:pt-9"
    >
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="reviews-title"
            className="text-xl font-black tracking-tight text-main lg:text-2xl"
          >
            Отзывы
          </h2>
          <div className="mt-2 flex items-center gap-2 text-sm text-second">
            <Stars value={averageRating ?? 0} />
            <span className="font-bold text-main">
              {averageRating === null
                ? "Пока нет оценок"
                : averageRating.toLocaleString("ru-RU", {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 2,
                  })}
            </span>
            <span>
              · {totalCount}{" "}
              {totalCount % 10 === 1 && totalCount % 100 !== 11
                ? "отзыв"
                : totalCount % 10 >= 2 &&
                    totalCount % 10 <= 4 &&
                    (totalCount % 100 < 10 || totalCount % 100 >= 20)
                  ? "отзыва"
                  : "отзывов"}
            </span>
          </div>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreate}
            className="min-h-10 rounded-xl border border-brand-outline bg-white px-4 text-sm font-bold text-brand-highlight-dark transition-colors hover:bg-brand-soft"
          >
            Оставить отзыв
          </button>
        )}
      </div>

      {loadError && (
        <div
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          role="alert"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={reload}
            className="font-semibold underline"
          >
            Повторить
          </button>
        </div>
      )}

      {isUserLoaded && !user && (
        <p className="mb-5 rounded-2xl border border-brand-border bg-brand-surface px-4 py-4 text-sm text-second">
          <Link href={loginHref} className="font-bold text-accent hover:underline">
            Войдите
          </Link>{" "}
          или зарегистрируйтесь, чтобы оставить отзыв.
        </p>
      )}

      {user && isEditorOpen && (
        <form
          className="mb-5 rounded-2xl border border-brand-border bg-brand-surface p-4 shadow-sm"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}
        >
          <h3 className="text-sm font-extrabold text-main">
            {editingReviewId ? "Изменить отзыв" : "Новый отзыв"}
          </h3>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <RatingInput
              value={rating}
              onChange={setRating}
              disabled={isSubmitting}
            />
            <span className="text-xs font-semibold text-second">
              {rating} из 5
            </span>
          </div>

          <label className="mt-3 block">
            <span className="sr-only">Комментарий</span>
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              maxLength={2000}
              rows={4}
              disabled={isSubmitting}
              placeholder="Поделитесь впечатлениями о торте"
              className="min-h-24 w-full resize-y rounded-xl border border-border bg-white px-3 py-2.5 text-sm leading-relaxed text-brand-ink outline-none transition placeholder:text-brand-quiet focus:border-brand-outline focus:ring-4 focus:ring-brand-outline/15 disabled:opacity-70"
            />
          </label>

          {formError && (
            <p className="mt-2 text-xs leading-5 text-rose-800" role="alert">
              {formError}
            </p>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-10 rounded-xl bg-brand-accent px-4 text-sm font-extrabold text-white transition-colors hover:bg-brand-accent-hover disabled:cursor-wait disabled:opacity-70"
            >
              {isSubmitting ? "Сохраняем…" : "Сохранить отзыв"}
            </button>
            <button
              type="button"
              onClick={closeEditor}
              disabled={isSubmitting}
              className="min-h-10 rounded-xl border border-border bg-white px-4 text-sm font-bold text-brand-subtle transition-colors hover:bg-brand-soft disabled:opacity-60"
            >
              Отмена
            </button>
          </div>
        </form>
      )}

      {isLoading && !data ? (
        <p className="rounded-2xl border border-brand-border bg-brand-surface px-4 py-5 text-sm text-second" role="status">
          Загружаем отзывы…
        </p>
      ) : reviews.length === 0 ? (
        <p className="flex items-center gap-2 rounded-2xl border border-brand-border bg-brand-surface px-4 py-5 text-sm text-second">
          <MessageSquare aria-hidden="true" size={17} />
          Пока нет отзывов. Станьте первым!
        </p>
      ) : (
        <ul className="grid gap-3">
          {reviews.map((review) => {
            const isMine = Boolean(user && review.authorName === user.name);
            const canDelete = Boolean(user && (isMine || isAdmin));

            return (
              <li
                key={review.id}
                className={`rounded-2xl border bg-white p-4 shadow-sm ${
                  isMine ? "border-brand-outline" : "border-brand-border"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-main">
                        {review.authorName || "Покупатель"}
                      </span>
                      {isMine && (
                        <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-bold text-accent">
                          Ваш отзыв
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-second">
                      <Stars value={review.rating} className="size-3.5" />
                      <span>{formatReviewDate(review.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {isMine && (
                      <button
                        type="button"
                        onClick={() => openEdit(review)}
                        aria-label="Изменить отзыв"
                        className="grid size-9 place-items-center rounded-lg text-brand-subtle transition-colors hover:bg-brand-soft hover:text-brand-highlight"
                      >
                        <Pencil aria-hidden="true" size={16} />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(review)}
                        disabled={deletingId === review.id}
                        aria-label="Удалить отзыв"
                        className="grid size-9 place-items-center rounded-lg text-brand-subtle transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                      >
                        <Trash2 aria-hidden="true" size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {review.comment && (
                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-brand-secondary">
                    {review.comment}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {formError && !isEditorOpen && (
        <p className="mt-3 text-sm text-rose-800" role="alert">
          {formError}
        </p>
      )}
    </section>
  );
}
