export type ProductOption = {
  id: string;
  name: string;
  description: string;
  price: number;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  images: string[];
  fillings: string[];
  decorations: string[];
  fillingOptions: ProductOption[];
  decorationOptions: ProductOption[];
  minWeight: number;
  maxWeight: number;
  price: number;
};

export type CreateProductInput = Omit<Product, "id">;
export type UpdateProductInput = CreateProductInput;
