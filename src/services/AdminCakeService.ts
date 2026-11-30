import { updateAdminProductWithOptions } from "@/app/(admin)/admin/product_card/[id]/actions";
import { fetchAdminProducts, fetchProductById } from "@/lib/galary";
import type { CatalogProductWriteInput } from "@/lib/schemas/product";
import type { Product } from "@/types/product";

export {
  cakeFillings,
  cakeDecorations,
  calculateAdminCakePrice,
} from "@/domain/pricing";
export type { CakeFillingId, CakeDecorationId } from "@/domain/pricing";

export type AdminCakeValues = {
  name: string;
  description: string;
  price: number;
  images: string[];
  /** ID начинок из справочника бэкенда. */
  fillingIds: string[];
  /** ID декора из справочника бэкенда. */
  decorationIds: string[];
  minWeight: string;
  maxWeight: string;
};

export type AdminCake = AdminCakeValues & {
  id: string;
  image: string;
};

function toAdminCake(product: Product): AdminCake {
  const minWeight = String(product.minWeight);
  const maxWeight = Math.max(product.minWeight, product.maxWeight);

  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    images: product.images,
    image: product.images[0] ?? "",
    fillingIds: product.fillingOptions
      .map((option) => option.id)
      .filter(Boolean),
    decorationIds: product.decorationOptions
      .map((option) => option.id)
      .filter(Boolean),
    minWeight,
    maxWeight: String(maxWeight),
  };
}

export async function listAdminCakes(): Promise<AdminCake[]> {
  const products = await fetchAdminProducts();
  return products.map(toAdminCake);
}

export async function getAdminCake(id: string): Promise<AdminCake | null> {
  const product = await fetchProductById(id);
  return product ? toAdminCake(product) : null;
}

export async function saveAdminCake(
  id: string,
  values: AdminCakeValues,
): Promise<AdminCake> {
  const product: CatalogProductWriteInput = {
    name: values.name,
    images: values.images,
    description: values.description,
    filling_ids: values.fillingIds,
    decoration_ids: values.decorationIds,
    minWeight: values.minWeight,
    maxWeight: values.maxWeight,
    cake_price: String(values.price),
  };

  await updateAdminProductWithOptions(id, product);

  return {
    ...values,
    id,
    image: values.images[0] ?? "",
  };
}
