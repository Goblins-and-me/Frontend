"use client";

import Image from "next/image";
import Link from "next/link";
import { CldUploadWidget } from "next-cloudinary";
import {
  ArrowLeft,
  Check,
  Plus,
  Save,
  Upload,
  X,
} from "lucide-react";
import {
  useEffect,
  useId,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { listCloudnaryImage } from "@/app/(admin)/admin/product_card/actions";
import { loadDecorations } from "@/app/actions/decorations";
import { loadFillings } from "@/app/actions/fillings";
import UploadImages from "@/components/catalog/UploadImages";
import type { AdminCakeValues } from "@/services/AdminCakeService";
import type { CatalogOption, Filling, Decoration } from "@/types/catalogOption";
import type { LoadImageType } from "@/types/loadImageType";

const isCloudinaryConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME &&
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET,
);

const inputClassName =
  "h-11 w-full rounded-xl border border-border bg-white px-3 text-sm text-brand-ink outline-none transition placeholder:text-brand-quiet focus:border-brand-outline focus:ring-4 focus:ring-brand-outline/15";
const textareaClassName =
  "min-h-24 w-full resize-y rounded-xl border border-border bg-white px-3 py-2.5 text-sm leading-relaxed text-brand-ink outline-none transition placeholder:text-brand-quiet focus:border-brand-outline focus:ring-4 focus:ring-brand-outline/15";
const secondaryButtonClassName =
  "mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-brand-outline bg-white px-3 text-xs font-bold text-brand-highlight-dark transition-colors hover:bg-brand-soft";

export const emptyProductValues: AdminCakeValues = {
  name: "",
  description: "",
  price: 0,
  images: [],
  fillingIds: [],
  decorationIds: [],
  minWeight: "1",
  maxWeight: "5",
};

function extractImageUrls(result: unknown): string[] {
  if (!result || typeof result !== "object" || !("info" in result)) return [];

  const info = (result as { info: unknown }).info;
  const entries = Array.isArray(info) ? info : [info];
  const urls: string[] = [];

  for (const entry of entries) {
    if (typeof entry === "string") {
      urls.push(entry);
      continue;
    }

    if (entry && typeof entry === "object" && "secure_url" in entry) {
      const url = (entry as { secure_url?: unknown }).secure_url;
      if (typeof url === "string") urls.push(url);
    }
  }

  return urls;
}

export function validateProductValues(values: AdminCakeValues): string | null {
  const minWeight = Number(values.minWeight);
  const maxWeight = Number(values.maxWeight);

  if (!values.name.trim()) return "Укажите название товара.";
  if (values.images.length === 0) return "Добавьте хотя бы одно фото торта.";
  if (!Number.isFinite(values.price) || values.price <= 0) {
    return "Укажите цену товара больше нуля.";
  }
  if (
    !Number.isFinite(minWeight) ||
    !Number.isFinite(maxWeight) ||
    minWeight <= 0 ||
    maxWeight < minWeight
  ) {
    return "Проверьте минимальный и максимальный вес торта.";
  }

  return null;
}

export function cleanProductValues(values: AdminCakeValues): AdminCakeValues {
  return {
    ...values,
    name: values.name.trim(),
    description: values.description.trim(),
    fillingIds: Array.from(new Set(values.fillingIds.map((id) => id.trim()))).filter(
      Boolean,
    ),
    decorationIds: Array.from(
      new Set(values.decorationIds.map((id) => id.trim())),
    ).filter(Boolean),
  };
}

type AdminProductFormProps = {
  mode: "create" | "edit";
  initialValues?: AdminCakeValues;
  onSubmit: (values: AdminCakeValues) => Promise<void>;
  /** Кнопка удаления и другие действия страницы. */
  headerAction?: ReactNode;
  /** Дополнительная информация в футере (например, текущая цена). */
  footerInfo?: ReactNode | ((values: AdminCakeValues) => ReactNode);
};

function Section({
  titleId,
  number,
  title,
  hint,
  children,
}: {
  titleId: string;
  number: string;
  title: string;
  hint: string;
  children: ReactNode;
}) {
  return (
    <section
      className="rounded-2xl border border-border bg-brand-surface p-5 shadow-sm"
      aria-labelledby={titleId}
    >
      <div className="mb-5 flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-xs font-extrabold text-brand-highlight-dark">
          {number}
        </span>
        <div>
          <h2 id={titleId} className="text-base font-extrabold text-brand-ink">
            {title}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-brand-muted">{hint}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

const optionPriceFormatter = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 2,
});

function OptionPicker({
  options,
  selectedIds,
  label,
  isLoading,
  error,
  onChange,
}: {
  options: CatalogOption[];
  selectedIds: string[];
  label: string;
  isLoading: boolean;
  error: string;
  onChange: (ids: string[]) => void;
}) {
  const selected = new Set(selectedIds);

  if (isLoading) {
    return (
      <p className="rounded-xl border border-border bg-white px-4 py-4 text-xs text-brand-muted">
        Загружаем {label.toLocaleLowerCase("ru-RU")}…
      </p>
    );
  }

  if (error) {
    return (
      <p
        className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800"
        role="alert"
      >
        {error}
      </p>
    );
  }

  if (options.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-white px-4 py-6 text-center text-xs leading-relaxed text-brand-muted">
        Справочник пуст. Добавьте {label.toLocaleLowerCase("ru-RU")} в разделе
        «Настройки».
      </p>
    );
  }

  return (
    <div className="grid gap-2">
      {options.map((option) => {
        const isSelected = selected.has(option.id);

        return (
          <label
            key={option.id}
            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
              isSelected
                ? "border-brand-outline bg-card"
                : "border-border bg-white hover:bg-brand-soft"
            }`}
          >
            <span className="flex min-w-0 items-center gap-3">
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() =>
                  onChange(
                    isSelected
                      ? selectedIds.filter((id) => id !== option.id)
                      : [...selectedIds, option.id],
                  )
                }
                className="hidden"
              />
              <span
                className={`grid size-5 flex-none place-items-center rounded-md border transition-colors ${
                  isSelected
                    ? "border-brand-accent bg-brand-accent"
                    : "border-border bg-white"
                }`}
              >
                {isSelected && (
                  <Check
                    aria-hidden="true"
                    className="size-3.5 text-white"
                    strokeWidth={3}
                  />
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-brand-ink">
                  {option.name}
                </span>
                {option.description && (
                  <span className="block truncate text-xs text-brand-muted">
                    {option.description}
                  </span>
                )}
              </span>
            </span>
            <span className="flex-none text-xs font-bold text-brand-muted">
              {option.price > 0
                ? `+${optionPriceFormatter.format(option.price)} BYN`
                : "Бесплатно"}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export default function AdminProductForm({
  mode,
  initialValues,
  onSubmit,
  headerAction,
  footerInfo,
}: AdminProductFormProps) {
  const idPrefix = useId();
  const [values, setValues] = useState<AdminCakeValues>(
    initialValues ?? emptyProductValues,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [cloudinaryImages, setCloudinaryImages] = useState<LoadImageType[]>(
    [],
  );
  const [fillingOptions, setFillingOptions] = useState<Filling[]>([]);
  const [decorationOptions, setDecorationOptions] = useState<Decoration[]>([]);
  const [isOptionsLoading, setIsOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");

  useEffect(() => {
    let isCurrent = true;

    Promise.allSettled([loadFillings(), loadDecorations()]).then(
      ([fillingsResult, decorationsResult]) => {
        if (!isCurrent) return;

        if (fillingsResult.status === "fulfilled") {
          setFillingOptions(fillingsResult.value);
        }
        if (decorationsResult.status === "fulfilled") {
          setDecorationOptions(decorationsResult.value);
        }

        const rejected = [fillingsResult, decorationsResult].find(
          (result) => result.status === "rejected",
        );
        if (rejected) {
          console.error("Не удалось загрузить справочники начинок и декора.", rejected.reason);
          setOptionsError(
            "Не удалось загрузить справочники начинок и декора. Обновите страницу.",
          );
        }

        setIsOptionsLoading(false);
      },
    );

    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    let isCurrent = true;

    listCloudnaryImage()
      .then((result) => {
        if (isCurrent) setCloudinaryImages(result.images);
      })
      .catch((error: unknown) => {
        console.error("Не удалось загрузить список фото Cloudinary.", error);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  function updateValue<K extends keyof AdminCakeValues>(
    key: K,
    value: AdminCakeValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function addImageUrls(urls: string[]) {
    setValues((current) => ({
      ...current,
      images: Array.from(new Set([...current.images, ...urls])),
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError("");

    const error = validateProductValues(values);
    if (error) {
      setSaveError(error);
      return;
    }

    setIsSaving(true);
    try {
      await onSubmit(cleanProductValues(values));
    } catch (error) {
      console.error("Не удалось сохранить товар.", error);
      setSaveError(
        error instanceof Error
          ? error.message
          : "Не удалось сохранить товар. Проверьте данные и попробуйте ещё раз.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  const isEdit = mode === "edit";
  const formId = `${idPrefix}-product-form`;
  const detailsTitleId = `${idPrefix}-details-title`;
  const imagesTitleId = `${idPrefix}-images-title`;
  const fillingsTitleId = `${idPrefix}-fillings-title`;
  const decorationsTitleId = `${idPrefix}-decorations-title`;
  const weightTitleId = `${idPrefix}-weight-title`;

  return (
    <div className="min-h-page-below-admin-header bg-screen px-7 pt-6 pb-0 text-brand-ink max-wide:px-5 max-xs:px-3 max-xs:pt-4">
      <div className="mx-auto w-full max-w-5xl pb-7">
        <Link
          href="/admin/gallery"
          className="inline-flex min-h-10 items-center gap-2 text-sm font-bold text-brand-subtle transition-colors hover:text-brand-highlight"
        >
          <ArrowLeft aria-hidden="true" size={17} />
          Галерея тортов
        </Link>

        <header className="my-5 flex items-start justify-between gap-4 max-xs:flex-col">
          <div>
            <p className="mb-1.5 text-xs font-extrabold uppercase tracking-widest text-brand-highlight">
              {isEdit ? "Редактирование" : "Новый товар"}
            </p>
            <h1 className="text-4xl font-extrabold tracking-tight text-brand-ink">
              {isEdit ? "Изменить товар" : "Добавить товар"}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-brand-subtle">
              {isEdit
                ? "Меняйте фото, начинки, декор и вес — лишнее можно удалить, нужное добавить."
                : "Загрузите несколько фото, выберите начинки и декор из справочника — остальное заполним мы."}
            </p>
          </div>
          {headerAction}
        </header>

        <form id={formId} onSubmit={handleSubmit}>
          <div className="grid gap-4">
            <Section
              titleId={detailsTitleId}
              number="01"
              title="О товаре"
              hint="Название, описание и цена"
            >
              <label className="grid gap-2">
                <span className="text-sm font-bold text-brand-secondary">
                  Название
                </span>
                <input
                  type="text"
                  value={values.name}
                  onChange={(event) => updateValue("name", event.target.value)}
                  maxLength={100}
                  required
                  placeholder="Например, торт «Наполеон»"
                  className={inputClassName}
                />
              </label>

              <label className="mt-3.5 grid gap-2">
                <span className="text-sm font-bold text-brand-secondary">
                  Описание
                </span>
                <textarea
                  value={values.description}
                  onChange={(event) =>
                    updateValue("description", event.target.value)
                  }
                  maxLength={2000}
                  rows={4}
                  placeholder="Кратко опишите торт и его особенности"
                  className={textareaClassName}
                />
              </label>

              <label className="mt-3.5 grid gap-2">
                <span className="text-sm font-bold text-brand-secondary">
                  Цена, BYN
                </span>
                <input
                  type="number"
                  value={Number.isFinite(values.price) ? values.price : ""}
                  onChange={(event) =>
                    updateValue("price", Number(event.target.value))
                  }
                  min="0"
                  step="0.01"
                  required
                  placeholder="120"
                  className={inputClassName}
                />
              </label>
            </Section>

            <Section
              titleId={imagesTitleId}
              number="02"
              title="Фото торта"
              hint={
                isEdit
                  ? "добавьте новые или удалите лишние"
                  : "можно загрузить несколько фото"
              }
            >
              {values.images.length > 0 ? (
                <div className="grid grid-cols-3 gap-2 max-xs:grid-cols-2 max-xs:gap-1.5">
                  {values.images.map((src, index) => (
                    <div
                      key={`${src}-${index}`}
                      className="relative h-24 overflow-hidden rounded-xl border border-border bg-brand-soft max-xs:h-20"
                    >
                      <Image
                        src={src}
                        alt={`Фото торта ${index + 1}`}
                        fill
                        sizes="160px"
                        className="object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateValue(
                            "images",
                            values.images.filter((_, itemIndex) => itemIndex !== index),
                          )
                        }
                        aria-label={`Удалить фото ${index + 1}`}
                        className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-white/90 text-brand-ink transition-colors hover:bg-white"
                      >
                        <X aria-hidden="true" size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-border bg-white px-4 py-6 text-center text-xs leading-relaxed text-brand-muted">
                  {isEdit
                    ? "Фото пока нет. Добавьте хотя бы одно."
                    : "Добавьте хотя бы одно фото торта."}
                </p>
              )}

              <div className="mt-3">
                <UploadImages
                  images={cloudinaryImages}
                  selectedUrls={values.images}
                  onSelect={addImageUrls}
                />
              </div>

              {isCloudinaryConfigured ? (
                <CldUploadWidget
                  uploadPreset={process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET}
                  options={{ sources: ["local"], multiple: true, maxFiles: 10 }}
                  onOpen={() => {
                    setUploadError("");
                    setIsUploading(true);
                  }}
                  onClose={() => setIsUploading(false)}
                  onError={(error) => {
                    console.error("Не удалось загрузить фото в Cloudinary.", error);
                    setUploadError(
                      "Не удалось загрузить фото. Проверьте настройки Cloudinary и попробуйте ещё раз.",
                    );
                    setIsUploading(false);
                  }}
                  onSuccess={(result) => {
                    setIsUploading(false);
                    const urls = extractImageUrls(result);
                    if (urls.length === 0) {
                      setUploadError(
                        "Cloudinary не вернул ссылки на загруженные фото.",
                      );
                      return;
                    }
                    addImageUrls(urls);
                    setUploadError("");
                  }}
                >
                  {({ open }) => (
                    <button
                      type="button"
                      onClick={() => open()}
                      disabled={isUploading}
                      className={secondaryButtonClassName}
                    >
                      <Upload aria-hidden="true" size={16} />
                      {isUploading ? "Загружаем фото…" : "Загрузить фото"}
                    </button>
                  )}
                </CldUploadWidget>
              ) : (
                <p className="mt-3 text-xs leading-relaxed text-brand-subtle">
                  Для загрузки задайте NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME и
                  NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET в .env.local.
                </p>
              )}
              {uploadError && (
                <p
                  className="mt-2.5 text-xs leading-relaxed text-rose-800"
                  role="alert"
                >
                  {uploadError}
                </p>
              )}
            </Section>

            <Section
              titleId={fillingsTitleId}
              number="03"
              title="Начинки"
              hint="Выберите доступные начинки из справочника"
            >
              <OptionPicker
                options={fillingOptions}
                selectedIds={values.fillingIds}
                label="Начинки"
                isLoading={isOptionsLoading}
                error={optionsError}
                onChange={(fillingIds) => updateValue("fillingIds", fillingIds)}
              />
            </Section>

            <Section
              titleId={decorationsTitleId}
              number="04"
              title="Декор"
              hint="Выберите доступные варианты декора из справочника"
            >
              <OptionPicker
                options={decorationOptions}
                selectedIds={values.decorationIds}
                label="Декор"
                isLoading={isOptionsLoading}
                error={optionsError}
                onChange={(decorationIds) =>
                  updateValue("decorationIds", decorationIds)
                }
              />
            </Section>

            <Section
              titleId={weightTitleId}
              number="05"
              title="Вес торта"
              hint="Минимальный и максимальный вес, кг"
            >
              <div className="grid gap-3 phone:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-sm font-bold text-brand-secondary">
                    Минимальный вес
                  </span>
                  <input
                    type="number"
                    value={values.minWeight}
                    onChange={(event) =>
                      updateValue("minWeight", event.target.value)
                    }
                    min="0.5"
                    step="0.5"
                    required
                    className={inputClassName}
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-bold text-brand-secondary">
                    Максимальный вес
                  </span>
                  <input
                    type="number"
                    value={values.maxWeight}
                    onChange={(event) =>
                      updateValue("maxWeight", event.target.value)
                    }
                    min="0.5"
                    step="0.5"
                    required
                    className={inputClassName}
                  />
                </label>
              </div>
            </Section>
          </div>
        </form>
      </div>

      <footer className="sticky bottom-0 z-20 mx-auto flex w-full max-w-5xl items-center justify-between gap-4 rounded-t-2xl border border-b-0 border-border bg-brand-surface/95 px-4 py-3.5 shadow-lg backdrop-blur-md max-xs:gap-2 max-xs:px-3">
        {typeof footerInfo === "function" ? (
          footerInfo(values)
        ) : footerInfo ? (
          footerInfo
        ) : (
          <Link
            href="/admin/gallery"
            className="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-bold text-brand-subtle transition-colors hover:text-brand-highlight"
          >
            <ArrowLeft aria-hidden="true" size={17} />
            Отмена
          </Link>
        )}
        {saveError && (
          <p className="m-0 max-w-md text-xs leading-relaxed text-rose-800" role="alert">
            {saveError}
          </p>
        )}
        <button
          type="submit"
          form={formId}
          disabled={isSaving}
          className="inline-flex min-h-12 flex-none items-center justify-center gap-2 rounded-xl bg-brand-accent px-4 text-sm font-extrabold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-accent-hover disabled:cursor-wait disabled:opacity-70 max-xs:min-h-11 max-xs:gap-1.5 max-xs:px-3 max-xs:text-xs"
        >
          {isEdit ? (
            <Save aria-hidden="true" size={18} />
          ) : (
            <Plus aria-hidden="true" size={18} />
          )}
          {isSaving
            ? isEdit
              ? "Сохраняем…"
              : "Создаём…"
            : isEdit
              ? "Сохранить изменения"
              : "Создать товар"}
        </button>
      </footer>
    </div>
  );
}
