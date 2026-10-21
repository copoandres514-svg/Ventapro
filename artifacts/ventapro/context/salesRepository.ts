import {
  parseStoredProducts,
  parseStoredSales,
  type Product,
  type Sale,
} from './salesModel.ts';

export const SALES_STORAGE_KEY = '@ventapro/sales';
export const PRODUCTS_STORAGE_KEY = '@ventapro/products';

export type KeyValueStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

export async function loadSalesData(storage: KeyValueStorage) {
  const [storedSales, storedProducts] = await Promise.all([
    storage.getItem(SALES_STORAGE_KEY),
    storage.getItem(PRODUCTS_STORAGE_KEY),
  ]);

  return {
    sales: parseStoredSales(storedSales),
    products: parseStoredProducts(storedProducts),
  };
}

export async function saveSales(storage: KeyValueStorage, sales: Sale[]) {
  await storage.setItem(SALES_STORAGE_KEY, JSON.stringify(sales));
}

export async function saveProducts(storage: KeyValueStorage, products: Product[]) {
  await storage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
}
