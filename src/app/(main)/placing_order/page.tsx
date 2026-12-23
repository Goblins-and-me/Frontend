"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CircleAlert,
  CircleCheck,
  MessageSquareText,
  PackageCheck,
  UserRound,
  X,
} from "lucide-react";
import Calendar from "@/components/calendar/Calendar";
import Modal from "@/components/ui/Modal";
import { CreateOrderApiRequestSchema } from "@/lib/schemas/order";
import { getCurrentUser, type CurrentUser } from "@/app/actions/session";
import { loadDaysOff } from "@/app/actions/daysOff";
import {
  clearCakeOrderDraft,
  getCakeOrderDraft,
  type CakeOrderDraft,
} from "@/services/CakeOrderDraft";
import { createOrderWithOptions, getPickupAvailability } from "./actions";

type OrderResultModalState =
  | { status: "success"; message: string; orderId?: string | number }
  | { status: "error"; message: string };

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatDisplayDate(date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return "";

  const parsedDate = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsedDate.getTime())
    ? ""
    : dateFormatter.format(parsedDate);
}

function OrderContent() {
  const router = useRouter();

  const [cake, setCake] = useState<CakeOrderDraft | null>(null);
  const [isDraftResolved, setIsDraftResolved] = useState(false);
  const [draftError, setDraftError] = useState("");
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isUserLoaded, setIsUserLoaded] = useState(false);
  const [pickupDate, setPickupDate] = useState("");
  const [showCalendar, setShowCalendar] = useState(false);
  const [orderResult, setOrderResult] = useState<OrderResultModalState | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [occupancyByDate, setOccupancyByDate] = useState<Record<string, number>>(
    {},
  );
  const [availabilityLoaded, setAvailabilityLoaded] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [availabilityReloadKey, setAvailabilityReloadKey] = useState(0);
  const [daysOff, setDaysOff] = useState<string[]>([]);

  useEffect(() => {
    let isCurrent = true;

    // sessionStorage доступен только в браузере, поэтому читаем черновик
    // после монтирования. Чтение без удаления переживает двойной mount в dev.
    void Promise.resolve().then(() => {
      try {
        // Черновик пишется только кнопкой «Заказать торт» на карточке товара.
        // Прямой заход на /placing_order его не имеет и уводит в каталог.
        const draft = getCakeOrderDraft();

        if (!isCurrent) return;

        if (!draft) {
          console.error("USE EFFECT() replace is faled");
          router.replace("/");
          return;
        }

        setCake(draft);
      } catch (error) {
        console.error("Не удалось загрузить конфигурацию торта.", error);
        clearCakeOrderDraft();
        if (isCurrent) {
          setDraftError(
            "Не удалось прочитать выбранный торт. Вернитесь в карточку товара и нажмите «Заказать торт» ещё раз.",
          );
        }
      } finally {
        if (isCurrent) setIsDraftResolved(true);
      }
    });

    return () => {
      isCurrent = false;
    };
  }, [router]);

  useEffect(() => {
    let isCurrent = true;

    getCurrentUser()
      .then((currentUser) => {
        if (isCurrent) setUser(currentUser);
      })
      .catch((error: unknown) => {
        console.error("Не удалось загрузить данные аккаунта.", error);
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

    getPickupAvailability()
      .then((occupancy) => {
        if (!isCurrent) return;
        setAvailabilityError("");
        setOccupancyByDate(occupancy);
        setAvailabilityLoaded(true);
      })
      .catch((error: unknown) => {
        console.error("Не удалось загрузить доступность дат.", error);
        if (isCurrent) {
          setOccupancyByDate({});
          setAvailabilityLoaded(false);
          setAvailabilityError(
            error instanceof Error
              ? error.message
              : "Не удалось загрузить доступные даты. Попробуйте ещё раз.",
          );
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [availabilityReloadKey]);

  useEffect(() => {
    let isCurrent = true;

    loadDaysOff()
      .then((loaded) => {
        if (!isCurrent) return;
        setDaysOff(loaded.map((dayOff) => dayOff.date));
      })
      .catch((error: unknown) => {
        // Выходные — дополнительное ограничение: без них календарь
        // продолжит работать по данным занятости.
        console.error("Не удалось загрузить выходные дни.", error);
      });

    return () => {
      isCurrent = false;
    };
  }, [availabilityReloadKey]);

  const formattedPickupDate = formatDisplayDate(pickupDate);

  function closeResultModal() {
    const shouldOpenOrders = orderResult?.status === "success";
    setOrderResult(null);
    if (shouldOpenOrders) router.push("/order");
  }

  async function handleSubmit() {
    if (!cake) return;

    setOrderResult(null);

    // Бэкенд определяет покупателя по сессии, а начинку и декор — по ID.
    const parsed = CreateOrderApiRequestSchema.safeParse({
      delivery_date: pickupDate,
      product_id: cake.productId,
      filling_id: cake.fillingId || null,
      decoration_id: cake.decorationId || null,
      weight: String(cake.weight),
    });

    if (!parsed.success) {
      setOrderResult({
        status: "error",
        message:
          parsed.error.issues[0]?.message ?? "Проверьте данные заказа.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await createOrderWithOptions(parsed.data);

      if (result.success) {
        // Заказ создан — черновик больше не нужен, прямой заход будет закрыт.
        clearCakeOrderDraft();
        setOrderResult({
          status: "success",
          message: result.message,
          orderId: result.order?.id,
        });
      } else {
        setOrderResult({ status: "error", message: result.message });
      }
    } catch (error) {
      console.error("Не удалось отправить заказ.", error);
      setOrderResult({
        status: "error",
        message: "Не удалось отправить заказ. Попробуйте ещё раз.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isDraftResolved || (!cake && !draftError)) {
    return (
      <main className="mx-auto grid min-h-[60vh] max-w-xl place-items-center px-6 text-center">
        <p className="text-sm text-second" role="status">
          Загружаем данные заказа…
        </p>
      </main>
    );
  }

  if (!cake) {
    return (
      <main className="mx-auto grid min-h-[60vh] max-w-xl place-items-center px-6 text-center">
        <div role="alert">
          <h1 className="text-2xl font-extrabold text-main">
            Не удалось открыть оформление
          </h1>
          <p className="mt-3 text-sm leading-6 text-second">{draftError}</p>
          <Link
            href="/"
            onClick={() => clearCakeOrderDraft()}
            className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-accent px-5 text-sm font-bold text-white transition-colors hover:brightness-95"
          >
            Вернуться в каталог
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-page-below-header bg-screen px-4 py-6 text-main sm:px-8 sm:py-10">
      <div className="mx-auto w-full max-w-5xl">
        <Link
          href="/"
          onClick={() => clearCakeOrderDraft()}
          className="mb-6 inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-semibold text-second transition-colors hover:bg-card hover:text-main"
        >
          <ArrowLeft aria-hidden="true" size={16} />
          Вернуться в каталог
        </Link>

        <header className="mb-7 sm:mb-9">
          <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-accent">
            Остался последний шаг
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Оформление заказа
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-second sm:text-base">
            Проверьте данные аккаунта и выберите удобную дату самовывоза.
          </p>
        </header>

        <div className="grid items-start gap-5 lg:grid-cols-5 lg:gap-7">
          <div className="space-y-5 lg:col-span-3">
            <section
              aria-labelledby="contact-heading"
              className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-7"
            >
              <div className="mb-6 flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-card text-accent">
                  <MessageSquareText aria-hidden="true" size={19} />
                </span>
                <div>
                  <h2 id="contact-heading" className="text-base font-extrabold">
                    Данные аккаунта
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-second">
                    Заказ привязывается к вашему аккаунту автоматически.
                  </p>
                </div>
              </div>

              {!isUserLoaded ? (
                <p className="text-sm text-second" role="status">
                  Проверяем аккаунт…
                </p>
              ) : user ? (
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div className="flex min-h-12 items-center gap-3 rounded-xl border border-border bg-screen px-4">
                    <UserRound aria-hidden="true" size={17} className="text-accent" />
                    <div className="min-w-0">
                      <dt className="text-xs text-second">Имя</dt>
                      <dd className="truncate text-sm font-semibold text-main">
                        {user.name || "—"}
                      </dd>
                    </div>
                  </div>
                  <div className="flex min-h-12 items-center gap-3 rounded-xl border border-border bg-screen px-4">
                    <MessageSquareText
                      aria-hidden="true"
                      size={17}
                      className="text-accent"
                    />
                    <div className="min-w-0">
                      <dt className="text-xs text-second">Email</dt>
                      <dd className="truncate text-sm font-semibold text-main">
                        {user.email || "—"}
                      </dd>
                    </div>
                  </div>
                </dl>
              ) : (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800" role="alert">
                  <Link
                    href={`/login?callbackUrl=${encodeURIComponent("/placing_order")}`}
                    className="font-bold underline"
                  >
                    Войдите в аккаунт
                  </Link>
                  , чтобы отправить заказ.
                </p>
              )}
            </section>

            <section
              aria-labelledby="pickup-heading"
              className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-7"
            >
              <div className="mb-5 flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-card text-accent">
                  <CalendarDays aria-hidden="true" size={19} />
                </span>
                <div>
                  <h2 id="pickup-heading" className="text-base font-extrabold">
                    Дата самовывоза
                  </h2>
                  <p className="mt-1 text-xs leading-5 text-second">
                    Выберите свободный день в календаре.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCalendar(true)}
                className="flex min-h-12 w-full items-center justify-between rounded-xl border border-border bg-white px-4 text-left text-sm transition hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <span className={formattedPickupDate ? "font-semibold" : "text-second"}>
                  {formattedPickupDate || "Выберите дату самовывоза"}
                </span>
                <CalendarDays aria-hidden="true" className="text-accent" size={18} />
              </button>

              {!availabilityLoaded && !availabilityError && (
                <p className="mt-2 text-xs text-second" role="status">
                  Проверяем занятость дат…
                </p>
              )}

              {availabilityError && (
                <div
                  className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5"
                  role="alert"
                >
                  <p className="text-xs font-medium text-red-700">
                    {availabilityError}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAvailabilityLoaded(false);
                      setAvailabilityError("");
                      setAvailabilityReloadKey((key) => key + 1);
                    }}
                    className="mt-2 min-h-9 rounded-lg border border-red-300 bg-white px-3 text-xs font-bold text-red-700 transition-colors hover:bg-red-100"
                  >
                    Повторить
                  </button>
                </div>
              )}
            </section>
          </div>

          <aside className="space-y-4 lg:col-span-2 lg:sticky lg:top-6">
            <section
              aria-labelledby="summary-heading"
              className="rounded-3xl border border-border bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="mb-5 flex items-center justify-between gap-3">
                <h2 id="summary-heading" className="text-base font-extrabold">
                  Ваш торт
                </h2>
                <span className="rounded-full bg-card px-3 py-1 text-xs font-bold text-accent">
                  На заказ
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl bg-screen">
                <div className="relative h-40 bg-screen">
                  <Image
                    src={cake.image}
                    alt={cake.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 360px"
                    className="object-cover"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-extrabold">{cake.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-second">
                    {cake.description}
                  </p>
                </div>
              </div>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-second">Начинка</dt>
                  <dd className="text-right font-semibold">
                    {cake.fillingName || "Без начинки"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-second">Вес</dt>
                  <dd className="text-right font-semibold">
                    {cake.weight.toLocaleString("ru-RU")} кг
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-second">Декор</dt>
                  <dd className="text-right font-semibold">
                    {cake.decorationName || "Без декора"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-second">Самовывоз</dt>
                  <dd className="max-w-3/5 text-right font-semibold">
                    {formattedPickupDate || "Выберите дату"}
                  </dd>
                </div>
              </dl>

              <div className="my-5 border-t border-dashed border-border" />

              <div className="flex items-end justify-between gap-4">
                <span className="text-sm font-bold">Итого</span>
                <span className="text-2xl font-extrabold tracking-tight">
                  {cake.price} <span className="text-base">BYN</span>
                </span>
              </div>

              {draftError && (
                <p className="mt-3 text-sm font-medium text-red-700" role="alert">
                  {draftError}
                </p>
              )}
              <button
                type="button"
                disabled={
                  isSubmitting ||
                  !availabilityLoaded ||
                  (isUserLoaded && !user)
                }
                onClick={handleSubmit}
                className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-bold text-white transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Check aria-hidden="true" size={17} />
                {isSubmitting ? "Отправка..." : "Отправить заказ"}
              </button>
              <p className="mt-3 text-center text-xs leading-5 text-second">
                Мы свяжемся с вами для подтверждения заказа.
              </p>
            </section>

            <div className="flex items-start gap-3 rounded-2xl border border-border bg-white/70 p-4 text-xs leading-5 text-second">
              <PackageCheck
                aria-hidden="true"
                className="mt-0.5 shrink-0 text-accent"
                size={17}
              />
              <p>
                Детали заказа и время самовывоза можно будет уточнить при
                подтверждении.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {showCalendar && (
        <Calendar
          onClose={() => setShowCalendar(false)}
          onSelect={setPickupDate}
          selectedDate={pickupDate || undefined}
          occupancyByDate={occupancyByDate}
          availabilityLoaded={availabilityLoaded}
          availabilityError={Boolean(availabilityError)}
          daysOff={daysOff}
        />
      )}

      <Modal
        open={orderResult !== null}
        onClose={closeResultModal}
        labelledBy="order-result-title"
        describedBy="order-result-description"
        className="w-full max-w-md rounded-3xl border border-brand-border bg-brand-surface p-6 shadow-2xl sm:p-8"
      >
        {orderResult && (
          <>
            <div className="flex items-start justify-between gap-4">
              <div
                className={`grid size-12 place-items-center rounded-2xl ${
                  orderResult.status === "success"
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-rose-100 text-rose-700"
                }`}
              >
                {orderResult.status === "success" ? (
                  <CircleCheck aria-hidden="true" size={24} />
                ) : (
                  <CircleAlert aria-hidden="true" size={24} />
                )}
              </div>
              <button
                type="button"
                onClick={closeResultModal}
                className="grid size-10 place-items-center rounded-full text-brand-muted transition-colors hover:bg-brand-soft"
                aria-label="Закрыть окно"
              >
                <X aria-hidden="true" size={20} />
              </button>
            </div>

            <h2
              id="order-result-title"
              className="mt-5 text-2xl font-extrabold leading-tight text-brand-ink"
            >
              {orderResult.status === "success"
                ? "Заказ оформлен!"
                : "Не удалось оформить заказ"}
            </h2>
            <p
              id="order-result-description"
              className="mt-3 text-sm leading-6 text-brand-subtle"
            >
              {orderResult.message}
            </p>

            {orderResult.status === "success" && orderResult.orderId && (
              <p className="mt-3 rounded-xl bg-card px-4 py-3 text-sm font-bold text-brand-ink">
                Номер заказа: {orderResult.orderId}
              </p>
            )}

            <button
              type="button"
              data-autofocus
              onClick={() => {
                if (orderResult.status === "success") {
                  setOrderResult(null);
                  router.push("/order");
                } else {
                  setOrderResult(null);
                }
              }}
              className="mt-6 min-h-12 w-full rounded-xl bg-accent px-4 text-sm font-extrabold text-white transition-colors hover:brightness-95"
            >
              {orderResult.status === "success"
                ? "Перейти к моим заказам"
                : "Вернуться к оформлению"}
            </button>
          </>
        )}
      </Modal>
    </main>
  );
}

export default function PlacingOrder() {
  return <OrderContent />;
}
