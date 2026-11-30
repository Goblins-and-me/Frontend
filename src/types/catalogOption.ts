export type CatalogOption = {
  id: string;
  name: string;
  description: string;
  price: number;
};

export type CatalogOptionInput = {
  name: string;
  description?: string;
  price: number | string;
};

export type Filling = CatalogOption;
export type FillingInput = CatalogOptionInput;

export type Decoration = CatalogOption;
export type DecorationInput = CatalogOptionInput;
