"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CalendarOff, Plus, Trash2 } from "lucide-react";

import {
  createDayOff,
  deleteDayOffById,
  loadDaysOff,
} from "@/app/actions/daysOff";
import type { DayOff } from "@/types/daysOff";

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

function todayKey(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function AdminDaysOffPage() {
  const [daysOff, setDaysOff] = useState<DayOff[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [date, setDate] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    loadDaysOff()
      .then((loaded) => {
        if (!isCurrent) return;
        setDaysOff(loaded);
        setLoadError("");
      })
      .catch((error: unknown) => {
        console.error("Не удалось загрузить выходные дни.", error);
        if (isCurrent) {
          setLoadError(
            getErrorMessage(error, "Не удалось загрузить выходные дни."),
          );
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [reloadKey]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFormError("Выберите дату.");
      return;
    }

    setIsSaving(true);
    try {
      await createDayOff({ date });
      setDate("");
      setReloadKey((key) => key + 1);
    } catch (error) {
      console.error("Не удалось добавить выходной день.", error);
      setFormError(
        getErrorMessage(error, "Не удалось добавить выходной день."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(dayOff: DayOff) {
    if (!window.confirm(`Сделать ${formatDate(dayOff.date)} рабочим днём?`)) {
      return;
    }

    setDeletingId(dayOff.id);
    setLoadError("");

    try {
      await deleteDayOffById(dayOff.id);
      setReloadKey((key) => key + 1);
    } catch (error) {
      console.error("Не удалось удалить выходной день.", error);
      setLoadError(
        getErrorMessage(error, "Не удалось удалить выходной день."),
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="w-full px-4 py-5 text-main sm:px-6 sm:py-6">
      <header className="mb-5">
        <h1 className="text-xl font-extrabold text-brand-ink">Выходные дни</h1>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-brand-muted">
          В эти даты покупатели не смогут оформить самовывоз. Список общий для
          календаря админки и формы заказа.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm"
      >
        <label className="grid gap-1.5">
          <span className="text-xs font-bold text-brand-muted">Дата</span>
          <input
            type="date"
            value={date}
            min={todayKey()}
            onChange={(event) => setDate(event.target.value)}
            required
            className="h-11 rounded-xl border border-border bg-white px-3 text-sm text-brand-ink outline-none transition focus:border-brand-outline focus:ring-4 focus:ring-brand-outline/15"
          />
        </label>

        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-accent px-4 text-sm font-extrabold text-white transition-colors hover:bg-brand-accent-hover disabled:cursor-wait disabled:opacity-70"
        >
          <Plus aria-hidden="true" size={16} />
          {isSaving ? "Добавляем…" : "Добавить выходной"}
        </button>

        {formError && (
          <p className="text-xs leading-5 text-rose-800" role="alert">
            {formError}
          </p>
        )}
      </form>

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

      <div className="rounded-2xl border border-border bg-white p-4 shadow-sm">
        {isLoading ? (
          <p className="text-sm text-brand-muted" role="status">
            Загружаем выходные…
          </p>
        ) : daysOff.length === 0 ? (
          <p className="flex items-center gap-2 rounded-xl border border-dashed border-border px-4 py-5 text-sm text-brand-muted">
            <CalendarOff aria-hidden="true" size={17} />
            Выходных дней пока нет.
          </p>
        ) : (
          <ul className="grid gap-2">
            {daysOff.map((dayOff) => (
              <li
                key={dayOff.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border px-3 py-2.5"
              >
                <span className="text-sm font-semibold text-brand-ink first-letter:uppercase">
                  {formatDate(dayOff.date)}
                </span>
                <button
                  type="button"
                  onClick={() => void handleDelete(dayOff)}
                  disabled={deletingId === dayOff.id}
                  aria-label={`Удалить выходной ${dayOff.date}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 aria-hidden="true" size={14} />
                  {deletingId === dayOff.id ? "Удаляем…" : "Удалить"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
