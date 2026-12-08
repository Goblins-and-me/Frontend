'use client';

import Link from 'next/link';
import { useEffect, useState } from "react";
import { useParams, useRouter } from 'next/navigation';
import Image from "next/image";
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { calculateConfiguredPrice } from "@/domain/pricing";
import ProductReviews from "@/components/reviews/ProductReviews";
import { getProductCard } from "./actions";
import {
  saveCakeOrderDraft,
  type CakeOrderDraft,
} from "@/services/CakeOrderDraft";
import type { Product } from "@/types/product";

const priceFormatter = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 2,
});

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [weight, setWeight] = useState<number>(1);
  const [fillingId, setFillingId] = useState<string>("");
  const [decorationId, setDecorationId] = useState<string | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isConfiguring, setIsConfiguring] = useState<boolean>(false);

  const [productCard, setProductCard] = useState<Product | null>(null);
  const [loadedProductId, setLoadedProductId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [orderDraftError, setOrderDraftError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const isLoading = loadedProductId !== id;

  const selectedProduct = productCard;

  useEffect(() => {
    let isCurrent = true;

    getProductCard(id)
      .then((product) => {
        if (!isCurrent) return;

        setLoadError(null);
        setProductCard(product);
        setIsConfiguring(false);
        setActiveImageIndex(0);
        setDecorationId(null);
        setWeight(product?.minWeight ?? 1);
        setFillingId(product?.fillingOptions[0]?.id ?? "");
      })
      .catch((error: unknown) => {
        console.error("Не удалось загрузить карточку товара.", error);
        if (!isCurrent) return;

        setLoadError("Не удалось загрузить карточку торта. Попробуйте ещё раз.");
        setProductCard(null);
        setIsConfiguring(false);
        setActiveImageIndex(0);
        setDecorationId(null);
        setWeight(1);
        setFillingId("");
      })
      .finally(() => {
        if (isCurrent) setLoadedProductId(id);
      });

    return () => {
      isCurrent = false;
    };
  }, [id, reloadKey]);

  const handleDecorationChange = (id: string) => {
    setDecorationId((current) => (current === id ? null : id));
  };

  if (isLoading) {
    return (
      <main className="flex min-h-page-below-header items-center justify-center bg-screen px-6 text-brand-ink">
        <div
          className="flex min-h-48 w-full max-w-xl flex-col items-center justify-center gap-4 rounded-2xl border border-brand-border bg-brand-surface p-6 text-center text-sm text-brand-muted"
          role="status"
        >
          <span
            aria-hidden="true"
            className="size-9 animate-spin rounded-full border-[3px] border-brand-outline/25 border-t-brand-accent"
          />
          <span>Загружаем карточку торта…</span>
        </div>
      </main>
    );
  }

  if (!selectedProduct) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-bold text-main">
          {loadError ? "Не удалось загрузить торт" : "Торт не найден"}
        </h1>
        <p className="text-second" role={loadError ? "alert" : undefined}>
          {loadError ?? "Возможно, товар был удалён или ссылка устарела."}
        </p>
        {loadError && (
          <button
            type="button"
            onClick={() => {
              setLoadError(null);
              setLoadedProductId(null);
              setReloadKey((key) => key + 1);
            }}
            className="rounded-xl bg-brand-accent px-5 py-3 text-sm font-bold text-white transition-colors hover:brightness-95"
          >
            Повторить
          </button>
        )}
        <Link href="/" className="font-semibold text-accent hover:underline">
          Вернуться в каталог
        </Link>
      </main>
    );
  }

  const productPrice = selectedProduct.price;
  const fillings = selectedProduct.fillingOptions;
  const decorations = selectedProduct.decorationOptions;
  const minWeight = selectedProduct.minWeight;
  const maxWeight = Math.max(minWeight, selectedProduct.maxWeight);
  const basePricePerKg =
    Number.isFinite(productPrice) && productPrice > 0 ? productPrice : 0;

  const productImages = selectedProduct.images;

  const safeImageIndex = productImages.length > 0
    ? Math.min(activeImageIndex, productImages.length - 1)
    : 0;
  const activeImage = productImages[safeImageIndex] ?? '';

  const goToImage = (direction: -1 | 1) => {
    if (productImages.length <= 1) return;
    setActiveImageIndex(
      (current) => (current + direction + productImages.length) % productImages.length,
    );
  };

  const selectedFilling =
    fillings.find((option) => option.id === fillingId) ?? fillings[0] ?? null;
  const selectedDecoration =
    decorations.find((option) => option.id === decorationId) ?? null;

  // Бэкенд считает так: cake_price * weight + filling.price + decoration.price.
  const calculatePrice = (): number =>
    calculateConfiguredPrice({
      basePrice: productPrice,
      weight,
      fillingPrice: selectedFilling?.price ?? 0,
      decorationPrice: selectedDecoration?.price ?? 0,
    });

  const currentPrice = calculatePrice();

  const priceText = `${priceFormatter.format(currentPrice)} BYN`;

  const product = {
    title: selectedProduct.name,
    description: selectedProduct.description,
    price_sea: priceText,
  };

  function handleOrder() {
    if (!selectedProduct) return;

    // Черновик сохраняется до перехода: placing_order не знает о товаре иначе.
    const draft: CakeOrderDraft = {
      productId: selectedProduct.id,
      title: selectedProduct.name,
      description: selectedProduct.description,
      image: productImages[0] ?? "/cake.png",
      weight,
      fillingId: selectedFilling?.id ?? "",
      fillingName: selectedFilling?.name ?? "",
      decorationId: selectedDecoration?.id || null,
      decorationName: selectedDecoration?.name ?? null,
      price: currentPrice,
    };

    try {
      saveCakeOrderDraft(draft);
      setOrderDraftError(null);
      router.push("/placing_order");
    } catch (error) {
      console.error("Не удалось сохранить настройки торта для заказа.", error);
      setOrderDraftError("Не удалось подготовить заказ. Попробуйте ещё раз.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-xl bg-screen antialiased md:max-w-3xl lg:max-w-7xl">
      <main className="flex min-h-page-below-header w-full flex-col bg-screen">
        <div className="flex min-h-16 shrink-0 items-center justify-between px-6 pt-5 pb-3 md:px-8 lg:px-10 lg:pt-6 lg:pb-4">
          <Link href="/" className="w-10 h-10 flex items-center justify-start text-main hover:opacity-70 transition" aria-label="Назад">
            <ChevronLeft className="w-6 h-6" strokeWidth={2} />
          </Link>
          <h1 className="text-lg font-bold tracking-wide text-main">
            {isConfiguring ? 'Настройка торта' : 'Карточка товара'}
          </h1>
        </div>

        <div className="px-6 pb-6 md:px-8 md:pb-10 lg:grid lg:grid-cols-2 lg:items-start lg:gap-11 lg:px-10 lg:pt-4 lg:pb-12">
          <div className="mb-4 lg:mb-0">
            <div className="relative flex h-64 max-h-64 w-full select-none items-center justify-center overflow-hidden rounded-2xl bg-transparent md:h-product-image-tablet md:max-h-product-image-tablet lg:h-product-image lg:rounded-3xl">
              {activeImage ? (
                <>
                  <Image
                    key={activeImage}
                    src={activeImage}
                    alt={`${product.title} — фото ${safeImageIndex + 1}`}
                    fill
                    className="object-contain pointer-events-none"
                    priority={safeImageIndex === 0}
                  />
                  {productImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => goToImage(-1)}
                        aria-label="Предыдущее фото"
                        className="absolute left-2 z-10 grid size-9 place-items-center rounded-full bg-white/85 text-main shadow-sm transition hover:bg-white"
                      >
                        <ChevronLeft className="size-5" strokeWidth={2.5} />
                      </button>
                      <button
                        type="button"
                        onClick={() => goToImage(1)}
                        aria-label="Следующее фото"
                        className="absolute right-2 z-10 grid size-9 place-items-center rounded-full bg-white/85 text-main shadow-sm transition hover:bg-white"
                      >
                        <ChevronRight className="size-5" strokeWidth={2.5} />
                      </button>
                      <span className="absolute bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-brand-ink/55 px-2.5 py-1 text-xs font-semibold text-white">
                        {safeImageIndex + 1} / {productImages.length}
                      </span>
                    </>
                  )}
                </>
              ) : (
                <p className="text-sm text-second">Фото торта пока нет</p>
              )}
            </div>

            {productImages.length > 1 && (
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {productImages.map((src, index) => (
                  <button
                    key={`${src}-${index}`}
                    type="button"
                    onClick={() => setActiveImageIndex(index)}
                    aria-label={`Показать фото ${index + 1}`}
                    aria-pressed={index === safeImageIndex}
                    className={`relative size-12 overflow-hidden rounded-lg border-2 bg-white transition-all ${
                      index === safeImageIndex
                        ? 'border-accent'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <Image
                      src={src}
                      alt=""
                      fill
                      sizes="48px"
                      className="object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex min-w-0 flex-col">
            <section className={`min-h-0 overflow-y-auto pr-1${isConfiguring ? " hidden md:block" : ""}`}>
              <h2 className="mb-1.5 text-xl font-black tracking-tight text-main lg:mb-3 lg:text-4xl">
                {product.title}
              </h2>
              <p className="text-sm font-normal leading-relaxed text-second lg:text-base">
                {product.description}
              </p>
            </section>

            <div className={`${isConfiguring ? "flex" : "hidden"} flex-col pt-2 text-left md:flex lg:pt-6`}>
              <h3 className="mb-3 text-center text-xs font-bold uppercase tracking-wider text-second md:hidden">
                Настройка торта
              </h3>

              <div className="grid select-none gap-4 pr-1 md:grid-cols-2 md:gap-3.5 md:space-y-0 lg:grid-cols-1 lg:gap-4">
                <div className="rounded-2xl border border-neutral-100 bg-white p-4 shadow-sm md:col-span-2 lg:col-span-1 lg:rounded-3xl lg:p-5">
                  <div className="flex justify-between items-center mb-1">
                    <h4 className="font-bold text-main text-sm">Вес торта</h4>
                    <span className="text-xs text-neutral-400 font-medium">
                      {priceFormatter.format(basePricePerKg)} BYN / кг
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline mb-3">
                    <span className="text-xs text-neutral-400">Выбранный вес</span>
                    <span className="text-lg font-black text-accent">{weight} кг</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium text-second">
                    <span>{minWeight} кг</span>
                    <input
                      type="range"
                      min={minWeight}
                      max={maxWeight}
                      step="0.5"
                      value={weight}
                      onChange={(e) => {
                        setWeight(parseFloat(e.target.value));
                      }}
                      className="w-full h-1.5 bg-neutral-100 rounded-lg appearance-none cursor-pointer accent-accent"
                    />
                    <span>{maxWeight} кг</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-neutral-100 shadow-sm">
                  <h4 className="font-bold text-main text-sm mb-3">Выбор начинки</h4>
                  {fillings.length > 0 ? (
                    <div className="space-y-2">
                      {fillings.map((option) => {
                        const isSelected = selectedFilling?.id === option.id;
                        const extra = option.price;
                        return (
                          <button
                            key={option.id || option.name}
                            type="button"
                            onClick={() => setFillingId(option.id)}
                            className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-xs font-bold transition-all ${isSelected
                              ? 'bg-card border-accent text-accent'
                              : 'bg-white border-neutral-100 text-main hover:bg-screen'
                              }`}
                          >
                            <span>{option.name}</span>
                            <span className={isSelected ? 'text-accent/80 font-medium' : 'text-neutral-400 font-medium'}>
                              {extra > 0
                                ? `+${priceFormatter.format(extra)} BYN`
                                : 'Базовая'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-neutral-400">Начинки не указаны.</p>
                  )}
                </div>

                <div className="rounded-2xl border border-neutral-100 bg-white p-4 shadow-sm lg:rounded-3xl lg:p-5">
                  <h4 className="font-bold text-main text-sm mb-3">Декор торта</h4>
                  {decorations.length > 0 ? (
                    <div className="space-y-3">
                      {decorations.map((option) => {
                        const isChecked = selectedDecoration?.id === option.id;
                        const extra = option.price;
                        return (
                          <label
                            key={option.id || option.name}
                            className="flex items-center justify-between cursor-pointer group"
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="radio"
                                name="decoration"
                                checked={isChecked}
                                onChange={() => handleDecorationChange(option.id)}
                                className="hidden"
                              />
                              <div className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all ${isChecked
                                ? 'bg-accent border-accent'
                                : 'border-separators bg-white group-hover:border-accent'
                                }`}>
                                {isChecked && (
                                  <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                                )}
                              </div>
                              <span className="text-xs font-semibold text-main">{option.name}</span>
                            </div>
                            <span className="text-xs font-bold text-neutral-400 text-right">
                              {extra > 0
                                ? `+${priceFormatter.format(extra)} BYN`
                                : 'Бесплатно'}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-neutral-400">Декор не указан.</p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-2">
              {!isConfiguring ? (
                <button
                  type="button"
                  onClick={() => setIsConfiguring(true)}
                  className="w-full rounded-2xl bg-accent py-3 text-sm font-bold tracking-wide text-white shadow-sm transition-all duration-200 hover:opacity-90 active:scale-95 md:hidden"
                >
                  Настроить
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsConfiguring(false)}
                  className="w-full rounded-2xl bg-accent py-4 text-sm font-bold tracking-wide text-white shadow-sm transition-all duration-200 hover:opacity-90 active:scale-95 md:hidden"
                >
                  Подтвердить : {product.price_sea}
                </button>
              )}
            </div>

            {orderDraftError && (
              <p className="mt-3 text-sm text-red-600" role="alert">
                {orderDraftError}
              </p>
            )}
            <footer className={`flex items-center justify-between border-t border-neutral-100 p-5 backdrop-blur-md${isConfiguring ? " hidden md:flex" : ""} lg:mt-6 lg:border-t-brand-border lg:bg-transparent lg:px-0 lg:pt-5 lg:pb-0 lg:backdrop-blur-none`}>
              <div className="flex flex-col">
                <span className="mb-0.5 text-xs font-bold uppercase tracking-wider text-neutral-400">Стоимость:</span>
                <span className="text-lg font-black text-main leading-none">{product.price_sea}</span>
              </div>
              <button
                type="button"
                onClick={handleOrder}
                className="rounded-2xl bg-accent px-6 py-3.5 text-sm font-bold tracking-wide text-white shadow-sm transition-all duration-200 hover:opacity-90 active:scale-95 lg:whitespace-nowrap"
              >
                Заказать торт
              </button>
            </footer>
          </div>
        </div>

        <div className="px-6 pb-10 md:px-8 lg:px-10">
          <ProductReviews productId={selectedProduct.id} />
        </div>
      </main>
    </div>
  );
}
