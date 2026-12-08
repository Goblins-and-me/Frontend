export const cakeFillings = [
  { id: "snickers", name: "«Сникерс»", pricePerKg: 0 },
  { id: "velvet", name: "«Красный бархат»", pricePerKg: 5 },
  { id: "mango", name: "«Манго-маракуйя»", pricePerKg: 8 },
] as const;

export const cakeDecorations = [
  { id: "berries", name: "Свежие ягоды", price: 15 },
  { id: "figures", name: "Шоколадные фигуры", price: 20 },
  { id: "photo", name: "Печать фото", price: 10 },
] as const;

export type CakeFillingId = (typeof cakeFillings)[number]["id"];
export type CakeDecorationId = (typeof cakeDecorations)[number]["id"];

export const DEFAULT_PRICE_PER_KG = 60;

export function normalizeOptionName(value: string): string {
  return value
    .replace(/[«»"']/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("ru-RU");
}

// Короткие русские названия приходили из старых карточек тортов.
const fillingAliases: Record<string, CakeFillingId> = {
  манго: "mango",
  "манго маракуйя": "mango",
};

const decorationAliases: Record<string, CakeDecorationId> = {
  ягоды: "berries",
  фигуры: "figures",
  фото: "photo",
};

function findFilling(value: string) {
  const name = normalizeOptionName(value);
  const alias = fillingAliases[name];

  return cakeFillings.find(
    (item) =>
      item.id === alias ||
      normalizeOptionName(item.name) === name ||
      normalizeOptionName(item.id) === name,
  );
}

function findDecoration(value: string) {
  const name = normalizeOptionName(value);
  const alias = decorationAliases[name];

  return cakeDecorations.find(
    (item) =>
      item.id === alias ||
      normalizeOptionName(item.name) === name ||
      normalizeOptionName(item.id) === name,
  );
}

export function getFillingPricePerKg(filling: string): number {
  return findFilling(filling)?.pricePerKg ?? 0;
}

export function getDecorationPrice(decoration: string): number {
  return findDecoration(decoration)?.price ?? 0;
}

type CalculateCakePriceInput = {
  /** Цена товара из карточки (обычно за минимальный вес). */
  productPrice: number;
  minWeight: number;
  weight: number;
  filling: string;
  selectedDecorations: string[];
};

export function calculateCakePrice({
  productPrice,
  minWeight,
  weight,
  filling,
  selectedDecorations,
}: CalculateCakePriceInput): number {
  const safeMinWeight = Number.isFinite(minWeight) && minWeight > 0 ? minWeight : 1;
  const basePricePerKg =
    Number.isFinite(productPrice) && productPrice > 0
      ? productPrice / safeMinWeight
      : DEFAULT_PRICE_PER_KG;
  const fillingExtraPerKg = getFillingPricePerKg(filling);
  const decorationsCost = selectedDecorations.reduce(
    (total, decoration) => total + getDecorationPrice(decoration),
    0,
  );

  return Math.round((basePricePerKg + fillingExtraPerKg) * weight + decorationsCost);
}

type CalculateConfiguredPriceInput = {
  /** Базовая цена торта из карточки (умножается на вес). */
  basePrice: number;
  weight: number;
  /** Надбавка за начинку (фиксированная сумма). */
  fillingPrice?: number;
  /** Надбавка за декор (фиксированная сумма). */
  decorationPrice?: number;
};

/**
 * Цена по актуальному контракту бэкенда:
 * `cake_price * weight + filling.price + decoration.price`.
 */
export function calculateConfiguredPrice({
  basePrice,
  weight,
  fillingPrice = 0,
  decorationPrice = 0,
}: CalculateConfiguredPriceInput): number {
  const safeBase = Number.isFinite(basePrice) && basePrice > 0 ? basePrice : 0;
  const safeWeight = Number.isFinite(weight) && weight > 0 ? weight : 0;
  const safeFilling = Number.isFinite(fillingPrice) ? fillingPrice : 0;
  const safeDecoration = Number.isFinite(decorationPrice) ? decorationPrice : 0;

  return (
    Math.round(
      (safeBase * safeWeight + safeFilling + safeDecoration) * 100,
    ) / 100
  );
}

/** Обратная совместимость для старого неиспользуемого расчёта в админке. */
export function calculateAdminCakePrice(
  weight: number,
  fillingId: CakeFillingId,
  decorationIds: CakeDecorationId[],
): number {
  const filling = cakeFillings.find((item) => item.id === fillingId);
  const selectedDecorations = cakeDecorations
    .filter((item) => decorationIds.includes(item.id))
    .map((item) => item.name);

  return calculateCakePrice({
    productPrice: DEFAULT_PRICE_PER_KG,
    minWeight: 1,
    weight,
    filling: filling?.name ?? "",
    selectedDecorations,
  });
}
