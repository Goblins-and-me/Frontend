export type CakeOrderDraft = {
  productId: string;
  title: string;
  description: string;
  image: string;
  weight: number;
  /** ID начинки из карточки товара (бэкенд принимает `filling_id`). */
  fillingId: string;
  fillingName: string;
  /** ID декора из карточки товара (бэкенд принимает один `decoration_id`). */
  decorationId: string | null;
  decorationName: string | null;
  price: number;
};

const storageKey = "sweet-story-cake-order-draft";

function isCakeOrderDraft(value: unknown): value is CakeOrderDraft {
  if (!value || typeof value !== "object") return false;

  const draft = value as Record<string, unknown>;
  return (
    typeof draft.productId === "string" &&
    draft.productId.length > 0 &&
    typeof draft.title === "string" &&
    typeof draft.description === "string" &&
    typeof draft.image === "string" &&
    typeof draft.weight === "number" &&
    Number.isFinite(draft.weight) &&
    draft.weight > 0 &&
    typeof draft.fillingId === "string" &&
    typeof draft.fillingName === "string" &&
    (draft.decorationId === null || typeof draft.decorationId === "string") &&
    (draft.decorationName === null ||
      typeof draft.decorationName === "string") &&
    typeof draft.price === "number" &&
    Number.isFinite(draft.price)
  );
}

export function saveCakeOrderDraft(draft: CakeOrderDraft) {
  window.sessionStorage.setItem(storageKey, JSON.stringify(draft));
}

/**
 * Прочитать черновик, не удаляя его. Чтение идемпотентно: React в dev
 * монтирует эффекты дважды, поэтому удаление при чтении потеряло бы товар
 * между первым и вторым проходом.
 */
export function getCakeOrderDraft(): CakeOrderDraft | null {
  const serializedDraft = window.sessionStorage.getItem(storageKey);
  if (!serializedDraft) return null;

  let parsedDraft: unknown;
  try {
    parsedDraft = JSON.parse(serializedDraft);
  } catch (error) {
    throw new Error("Не удалось прочитать настройки торта для заказа.", {
      cause: error,
    });
  }

  if (!isCakeOrderDraft(parsedDraft)) {
    throw new Error("Настройки торта для заказа имеют неверный формат.");
  }

  return parsedDraft;
}

/** Забрать черновик: используется после успешной отправки заказа. */
export function consumeCakeOrderDraft(): CakeOrderDraft | null {
  const draft = getCakeOrderDraft();
  if (draft) clearCakeOrderDraft();
  return draft;
}

/** Удалить битый или более ненужный черновик. */
export function clearCakeOrderDraft() {
  window.sessionStorage.removeItem(storageKey);
}
