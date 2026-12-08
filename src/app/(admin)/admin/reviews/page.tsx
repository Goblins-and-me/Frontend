"use client";

import { useEffect, useMemo, useState } from "react";
import { MessageSquare, Search, Star, Trash2 } from "lucide-react";

import {
  deleteProductReview,
  loadProductReviews,
} from "@/app/actions/reviews";
import { listAdminCakes } from "@/services/AdminCakeService";
import type { ProductReview } from "@/types/review";

type ModerationReview = ProductReview & {
  productName: string;
};

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatReviewDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : dateFormatter.format(date);
}

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <Star
          key={index}
          className={`size-3.5 ${
            index < Math.round(value)
              ? "fill-amber-400 text-amber-400"
              : "text-brand-border"
          }`}
        />
      ))}
    </span>
  );
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ModerationReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    listAdminCakes()
      .then(async (cakes) => {
        const results = await Promise.allSettled(
          cakes.map(async (cake) => {
            const data = await loadProductReviews(cake.id);
            return data.reviews.map((review) => ({
              ...review,
              productName: cake.name,
            }));
          }),
        );

        if (!isCurrent) return;

        const collected: ModerationReview[] = [];
        let failedCount = 0;

        for (const result of results) {
          if (result.status === "fulfilled") {
            collected.push(...result.value);
          } else {
            failedCount += 1;
            console.error("Не удалось загрузить отзывы товара.", result.reason);
          }
        }

        collected.sort(
          (left, right) =>
            new Date(right.createdAt).getTime() -
            new Date(left.createdAt).getTime(),
        );

        setReviews(collected);
        setLoadError(
          failedCount > 0
            ? `Не удалось загрузить отзывы для ${failedCount} товар(а/ов).`
            : "",
        );
      })
      .catch((error: unknown) => {
        console.error("Не удалось загрузить список товаров.", error);
        if (isCurrent) {
          setLoadError(getErrorMessage(error, "Не удалось загрузить отзывы."));
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [reloadKey]);

  const visibleReviews = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("ru-RU");
    if (!query) return reviews;

    return reviews.filter((review) =>
      [review.authorName, review.comment, review.productName].some((value) =>
        value.toLocaleLowerCase("ru-RU").includes(query),
      ),
    );
  }, [reviews, search]);

  async function handleDelete(review: ModerationReview) {
    if (
      !window.confirm(
        `Удалить отзыв ${review.authorName || "покупателя"} о торте «${review.productName}»?`,
      )
    ) {
      return;
    }

    setDeletingId(review.id);
    setLoadError("");

    try {
      await deleteProductReview(review.productId, review.id);
      setReviews((current) =>
        current.filter(
          (item) =>
            item.id !== review.id || item.productId !== review.productId,
        ),
      );
    } catch (error) {
      console.error("Не удалось удалить отзыв.", error);
      setLoadError(getErrorMessage(error, "Не удалось удалить отзыв."));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="w-full px-4 py-5 text-main sm:px-6 sm:py-6">
      <header className="mb-5">
        <h1 className="text-xl font-extrabold text-brand-ink">Отзывы</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-brand-muted">
          Все отзывы покупателей по товарам. Удаляйте спам и некорректные
          сообщения — отзыв исчезнет и с карточки товара.
        </p>
      </header>

      <label className="mb-5 flex h-11 w-full max-w-xl items-center gap-2.5 rounded-xl border border-border bg-brand-surface px-3 text-brand-muted transition-colors focus-within:border-brand-outline focus-within:ring-4 focus-within:ring-brand-outline/15">
        <Search aria-hidden="true" size={17} />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Поиск по автору, тексту или торту"
          aria-label="Поиск отзывов"
          className="w-full min-w-0 border-0 bg-transparent text-sm text-brand-ink outline-none placeholder:text-brand-quiet"
        />
      </label>

      {loadError && (
        <div
          className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
          role="alert"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="font-bold underline"
          >
            Повторить
          </button>
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-brand-muted" role="status">
          Загружаем отзывы…
        </p>
      ) : visibleReviews.length === 0 ? (
        <p className="flex items-center gap-2 rounded-2xl border border-dashed border-border bg-white px-4 py-6 text-sm text-brand-muted">
          <MessageSquare aria-hidden="true" size={17} />
          {search ? "Ничего не найдено." : "Отзывов пока нет."}
        </p>
      ) : (
        <ul className="grid gap-3">
          {visibleReviews.map((review) => (
            <li
              key={`${review.productId}-${review.id}`}
              className="rounded-2xl border border-border bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-brand-ink">
                      {review.authorName || "Покупатель"}
                    </span>
                    <Stars value={review.rating} />
                    <span className="text-xs text-brand-muted">
                      {formatReviewDate(review.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold text-brand-muted">
                    Товар: {review.productName}
                  </p>
                  {review.comment && (
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-brand-ink">
                      {review.comment}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void handleDelete(review)}
                  disabled={deletingId === review.id}
                  aria-label={`Удалить отзыв ${review.authorName || "покупателя"}`}
                  className="inline-flex min-h-9 flex-none items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 aria-hidden="true" size={14} />
                  {deletingId === review.id ? "Удаляем…" : "Удалить"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
