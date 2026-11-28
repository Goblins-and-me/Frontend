import { updateAdminProduct } from "@/app/(admin)/admin/product_card/[id]/actions";
import { fetchAdminProducts } from "@/lib/galary";
import type { AdminProductUpdateRequest } from "@/types/adminCake";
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
  fillings: string[];
  decorations: string[];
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
    fillings: product.fillings,
    decorations: product.decorations,
    minWeight,
    maxWeight: String(maxWeight),
  };
}

export async function listAdminCakes(): Promise<AdminCake[]> {
  const products = await fetchAdminProducts();
  return products.map(toAdminCake);
}

export async function getAdminCake(id: string): Promise<AdminCake | null> {
  const cakes = await listAdminCakes();
  return cakes.find((cake) => cake.id === id) ?? null;
}

export async function saveAdminCake(
  id: string,
  values: AdminCakeValues,
): Promise<AdminCake> {
  const product: AdminProductUpdateRequest = {
    name: values.name,
    images: values.images,
    description: values.description,
    fillings: values.fillings,
    decorations: values.decorations,
    minWeight: values.minWeight,
    maxWeight: values.maxWeight,
    cake_price: String(values.price),
  };

  await updateAdminProduct(id, product);

  return {
    ...values,
    id,
    image: values.images[0] ?? "",
  };
}
