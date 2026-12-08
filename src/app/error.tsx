"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto grid min-h-[70vh] max-w-xl place-items-center px-6 text-center">
      <section role="alert">
        <p className="text-sm font-extrabold uppercase tracking-widest text-brand-highlight">
          Ошибка
        </p>
        <h1 className="mt-3 text-3xl font-extrabold text-brand-ink">
          Что-то пошло не так
        </h1>
        <p className="mt-3 text-sm leading-6 text-brand-subtle">
          Не удалось загрузить страницу. Попробуйте ещё раз или вернитесь в каталог.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={retry}
            className="min-h-12 rounded-xl bg-brand-accent px-5 text-sm font-extrabold text-white transition-colors hover:bg-brand-accent-hover"
          >
            Повторить
          </button>
          <Link
            href="/"
            className="grid min-h-12 place-items-center rounded-xl border border-brand-border bg-brand-surface px-5 text-sm font-bold text-brand-secondary transition-colors hover:bg-brand-soft"
          >
            В каталог
          </Link>
        </div>
      </section>
    </main>
  );
}
