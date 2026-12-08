"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Trash2, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { deleteAdminProduct } from "@/app/(admin)/admin/product_card/[id]/actions";
import AdminProductForm from "@/components/admin/AdminProductForm";
import Modal from "@/components/ui/Modal";
import {
  getAdminCake,
  saveAdminCake,
  type AdminCakeValues,
} from "@/services/AdminCakeService";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [initialValues, setInitialValues] = useState<AdminCakeValues | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, startDelete] = useTransition();

  useEffect(() => {
    let isCurrent = true;

    getAdminCake(id)
      .then((cake) => {
        if (!isCurrent) return;
        if (!cake) {
          setLoadError("Торт не найден. Возможно, он был удалён из галереи.");
          return;
        }

        setInitialValues({
          name: cake.name,
          description: cake.description,
          price: cake.price,
          images: cake.images,
          fillingIds: cake.fillingIds,
          decorationIds: cake.decorationIds,
          minWeight: cake.minWeight,
          maxWeight: cake.maxWeight,
        });
      })
      .catch((error: unknown) => {
        console.error("Не удалось загрузить данные торта.", error);
        if (isCurrent) {
          setLoadError("Не удалось загрузить торт. Попробуйте обновить страницу.");
        }
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [id]);

  async function handleSave(values: AdminCakeValues) {
    await saveAdminCake(id, values);
    router.push("/admin/gallery");
    router.refresh();
  }

  function handleDelete() {
    setDeleteError("");
    startDelete(async () => {
      try {
        await deleteAdminProduct(id);
        router.push("/admin/gallery");
        router.refresh();
      } catch (error) {
        console.error("Не удалось удалить товар.", error);
        setDeleteError(
          error instanceof Error
            ? error.message
            : "Не удалось удалить товар. Попробуйте ещё раз.",
        );
      }
    });
  }

  if (isLoading) {
    return (
      <section className="min-h-page-below-admin-header bg-screen px-7 py-6 text-brand-ink max-wide:px-5 max-xs:px-3 max-xs:pt-4">
        <div
          className="mx-auto my-10 flex min-h-48 max-w-xl flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-brand-surface p-6 text-center text-sm text-brand-subtle"
          role="status"
        >
          <span
            aria-hidden="true"
            className="size-9 animate-spin rounded-full border-[3px] border-brand-outline/25 border-t-brand-accent"
          />
          <span>Загружаем карточку торта…</span>
        </div>
      </section>
    );
  }

  if (loadError || !initialValues) {
    return (
      <section className="min-h-page-below-admin-header bg-screen px-7 py-6 text-brand-ink max-wide:px-5 max-xs:px-3 max-xs:pt-4">
        <div className="mx-auto my-10 grid max-w-xl justify-items-center gap-3 rounded-2xl border border-border bg-brand-surface p-6 text-center">
          <p className="text-sm text-rose-800" role="alert">
            {loadError || "Торт не найден."}
          </p>
          <Link
            href="/admin/gallery"
            className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-brand-subtle transition-colors hover:text-brand-highlight"
          >
            <ArrowLeft aria-hidden="true" size={17} />
            Вернуться в галерею
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
      <AdminProductForm
        mode="edit"
        initialValues={initialValues}
        onSubmit={handleSave}
        headerAction={
          <button
            type="button"
            onClick={() => {
              setDeleteError("");
              setIsDeleteConfirmOpen(true);
            }}
            className="inline-flex min-h-10 flex-none items-center gap-2 rounded-xl border border-rose-200 bg-white px-3 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-50"
          >
            <Trash2 aria-hidden="true" size={16} />
            Удалить торт
          </button>
        }
        footerInfo={(values) => (
          <div className="grid gap-1">
            <span className="text-xs font-semibold text-brand-muted">
              Цена товара
            </span>
            <strong className="text-xl font-extrabold text-brand-ink max-xs:text-lg">
              {(Number.isFinite(values.price) ? values.price : 0).toFixed(2)} BYN
            </strong>
          </div>
        )}
      />

      <Modal
        open={isDeleteConfirmOpen}
        onClose={() => {
          if (!isDeleting) setIsDeleteConfirmOpen(false);
        }}
        labelledBy="delete-product-title"
        describedBy="delete-product-description"
        className="w-full max-w-md rounded-3xl border border-brand-border bg-brand-surface shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-brand-border px-5 py-4 phone:px-6">
          <div>
            <h2 id="delete-product-title" className="text-xl font-extrabold text-brand-ink">
              Удалить торт?
            </h2>
            <p
              id="delete-product-description"
              className="mt-1 text-xs leading-relaxed text-brand-muted"
            >
              Товар будет удалён из галереи. Это действие нельзя отменить.
            </p>
          </div>
          <button
            type="button"
            data-autofocus
            onClick={() => setIsDeleteConfirmOpen(false)}
            disabled={isDeleting}
            aria-label="Закрыть окно"
            className="grid size-10 flex-none place-items-center rounded-full text-brand-muted transition-colors hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-60"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </header>

        <div className="px-5 py-5 phone:px-6">
          <p className="text-sm text-brand-secondary">
            Удаляемый товар: <strong>{initialValues.name || "Без названия"}</strong>
          </p>
          {deleteError && (
            <p
              className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-800"
              role="alert"
            >
              {deleteError}
            </p>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-brand-border px-5 py-4 phone:px-6">
          <button
            type="button"
            onClick={() => setIsDeleteConfirmOpen(false)}
            disabled={isDeleting}
            className="min-h-10 rounded-xl border border-brand-border bg-white px-4 text-sm font-bold text-brand-subtle transition-colors hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-60"
          >
            Отмена
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isDeleting}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-extrabold text-white transition-colors hover:bg-rose-700 disabled:cursor-wait disabled:opacity-70"
          >
            <Trash2 aria-hidden="true" size={16} />
            {isDeleting ? "Удаляем…" : "Удалить"}
          </button>
        </footer>
      </Modal>
    </>
  );
}
