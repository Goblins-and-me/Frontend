"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";

import {
  createDecoration,
  deleteDecoration,
  loadDecorations,
  updateDecoration,
} from "@/app/actions/decorations";
import {
  createFilling,
  deleteFilling,
  loadFillings,
  updateFilling,
} from "@/app/actions/fillings";
import type { CatalogOption, CatalogOptionInput } from "@/types/catalogOption";

const priceFormatter = new Intl.NumberFormat("ru-RU", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

type CatalogKind = "filling" | "decoration";

type CatalogActions = {
  load: () => Promise<CatalogOption[]>;
  create: (input: CatalogOptionInput) => Promise<CatalogOption>;
  update: (id: string, input: CatalogOptionInput) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
};

const actionsByKind: Record<CatalogKind, CatalogActions> = {
  filling: {
    load: loadFillings,
    create: createFilling,
    update: updateFilling,
    remove: deleteFilling,
  },
  decoration: {
    load: loadDecorations,
    create: createDecoration,
    update: updateDecoration,
    remove: deleteDecoration,
  },
};

type FormValues = {
  name: string;
  description: string;
  price: string;
};

const emptyForm: FormValues = { name: "", description: "", price: "" };

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function CatalogOptionsManager({
  kind,
  title,
  description,
}: {
  kind: CatalogKind;
  title: string;
  description: string;
}) {
  const actions = actionsByKind[kind];

  const [items, setItems] = useState<CatalogOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState<FormValues>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    actions
      .load()
      .then((loaded) => {
        if (!isCurrent) return;
        setItems(loaded);
        setLoadError("");
      })
      .catch((error: unknown) => {
        console.error(`Не удалось загрузить ${title.toLowerCase()}.`, error);
        if (isCurrent) {
          setLoadError(
            getErrorMessage(
              error,
              `Не удалось загрузить ${title.toLowerCase()}.`,
            ),
          );
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
    // actions стабильны: это ссылки на Server Actions одного и того же вида.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, reloadKey]);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setFormError("");
  }

  function startEdit(item: CatalogOption) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description,
      price: String(item.price),
    });
    setFormError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const payload: CatalogOptionInput = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: form.price.trim(),
    };

    if (!payload.name) {
      setFormError("Укажите название.");
      return;
    }

    if (payload.price === "" || Number.isNaN(Number(payload.price))) {
      setFormError("Укажите корректную цену.");
      return;
    }

    setIsSaving(true);
    try {
      if (editingId) {
        await actions.update(editingId, payload);
      } else {
        await actions.create(payload);
      }

      resetForm();
      setReloadKey((key) => key + 1);
    } catch (error) {
      console.error("Не удалось сохранить элемент справочника.", error);
      setFormError(
        getErrorMessage(error, "Не удалось сохранить. Попробуйте ещё раз."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(item: CatalogOption) {
    if (!window.confirm(`Удалить «${item.name}»?`)) return;

    setDeletingId(item.id);
    setLoadError("");

    try {
      await actions.remove(item.id);
      if (editingId === item.id) resetForm();
      setReloadKey((key) => key + 1);
    } catch (error) {
      console.error("Не удалось удалить элемент справочника.", error);
      setLoadError(
        getErrorMessage(error, "Не удалось удалить. Попробуйте ещё раз."),
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-6">
      <header className="mb-4">
        <h2 className="text-lg font-extrabold text-brand-ink">{title}</h2>
        <p className="mt-1 text-xs leading-5 text-brand-muted">{description}</p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="mb-5 grid gap-3 rounded-2xl border border-border bg-screen p-3.5 sm:grid-cols-[1fr_1fr_110px]"
      >
        <label className="grid gap-1.5">
          <span className="text-xs font-bold text-brand-muted">Название</span>
          <input
            type="text"
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({ ...current, name: event.target.value }))
            }
            maxLength={100}
            required
            placeholder="Например, «Сникерс»"
            className="h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-brand-ink outline-none transition placeholder:text-brand-quiet focus:border-brand-outline focus:ring-4 focus:ring-brand-outline/15"
          />
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-bold text-brand-muted">Описание</span>
          <input
            type="text"
            value={form.description}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                description: event.target.value,
              }))
            }
            maxLength={2000}
            placeholder="Необязательно"
            className="h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-brand-ink outline-none transition placeholder:text-brand-quiet focus:border-brand-outline focus:ring-4 focus:ring-brand-outline/15"
          />
        </label>

        <label className="grid gap-1.5">
          <span className="text-xs font-bold text-brand-muted">Цена, BYN</span>
          <input
            type="number"
            value={form.price}
            onChange={(event) =>
              setForm((current) => ({ ...current, price: event.target.value }))
            }
            min="0"
            step="0.01"
            required
            placeholder="0.00"
            className="h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-brand-ink outline-none transition placeholder:text-brand-quiet focus:border-brand-outline focus:ring-4 focus:ring-brand-outline/15"
          />
        </label>

        <div className="flex items-center gap-2 sm:col-span-3">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-accent px-4 text-sm font-extrabold text-white transition-colors hover:bg-brand-accent-hover disabled:cursor-wait disabled:opacity-70"
          >
            {editingId ? (
              <Check aria-hidden="true" size={16} />
            ) : (
              <Plus aria-hidden="true" size={16} />
            )}
            {isSaving
              ? "Сохраняем…"
              : editingId
                ? "Сохранить"
                : "Добавить"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              disabled={isSaving}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-white px-4 text-sm font-bold text-brand-subtle transition-colors hover:bg-brand-soft disabled:opacity-60"
            >
              <X aria-hidden="true" size={16} />
              Отмена
            </button>
          )}
          {formError && (
            <p className="text-xs leading-5 text-rose-800" role="alert">
              {formError}
            </p>
          )}
        </div>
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

      {isLoading ? (
        <p className="text-sm text-brand-muted" role="status">
          Загружаем…
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-5 text-center text-sm text-brand-muted">
          Пока пусто. Добавьте первый элемент.
        </p>
      ) : (
        <ul className="grid gap-2">
          {items.map((item) => (
            <li
              key={item.id}
              className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${
                editingId === item.id
                  ? "border-brand-outline bg-card"
                  : "border-border bg-white"
              }`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-brand-ink">
                  {item.name}
                </p>
                {item.description && (
                  <p className="truncate text-xs text-brand-muted">
                    {item.description}
                  </p>
                )}
              </div>
              <div className="flex flex-none items-center gap-2">
                <span className="text-xs font-bold text-brand-muted">
                  {priceFormatter.format(item.price)} BYN
                </span>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  aria-label={`Изменить «${item.name}»`}
                  className="grid size-8 place-items-center rounded-lg text-brand-subtle transition-colors hover:bg-brand-soft hover:text-brand-highlight"
                >
                  <Pencil aria-hidden="true" size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item)}
                  disabled={deletingId === item.id}
                  aria-label={`Удалить «${item.name}»`}
                  className="grid size-8 place-items-center rounded-lg text-brand-subtle transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                >
                  <Trash2 aria-hidden="true" size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
