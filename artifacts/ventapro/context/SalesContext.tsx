import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type ProductId = 'product-1' | 'product-2' | 'product-3' | 'product-4' | 'product-5';

export type Product = {
  id: ProductId;
  name: string;
};

export type Sale = {
  id: string;
  productId: ProductId;
  date: string;
  quantity: number;
};

export const PRODUCTS: Product[] = [
  { id: 'product-1', name: 'Producto 1' },
  { id: 'product-2', name: 'Producto 2' },
  { id: 'product-3', name: '' },
  { id: 'product-4', name: '' },
  { id: 'product-5', name: '' },
];

const SALES_STORAGE_KEY = '@ventapro/sales';
const PRODUCTS_STORAGE_KEY = '@ventapro/products';

type SalesContextValue = {
  sales: Sale[];
  products: Product[];
  isHydrated: boolean;
  addSale: (sale: Omit<Sale, 'id'>) => Promise<void>;
  saveProducts: (nextProducts: Product[]) => Promise<void>;
};

const SalesContext = createContext<SalesContextValue | null>(null);

function createSaleId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function SalesProvider({ children }: { children: React.ReactNode }) {
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    let isMounted = true;

    Promise.all([AsyncStorage.getItem(SALES_STORAGE_KEY), AsyncStorage.getItem(PRODUCTS_STORAGE_KEY)])
      .then(([storedSales, storedProducts]) => {
        if (!isMounted) return;

        if (storedSales) {
          try {
          const parsedSales = JSON.parse(storedSales) as Sale[];
          if (Array.isArray(parsedSales)) setSales(parsedSales);
          } catch {
            // Invalid local data is ignored so the app can still open.
          }
        }

        if (storedProducts) {
          try {
            const parsedProducts = JSON.parse(storedProducts) as Product[];
            const storedNames = new Map(
              Array.isArray(parsedProducts)
                ? parsedProducts.map((product) => [product.id, product.name])
                : [],
            );
            const migratedProducts = PRODUCTS.map((product) => {
              const storedName = storedNames.get(product.id);
              return {
                ...product,
                name: typeof storedName === 'string' ? storedName.trim() : product.name,
              };
            });
            const hasConfiguredProduct = migratedProducts.some((product) => product.name.length > 0);
            if (hasConfiguredProduct) setProducts(migratedProducts);
          } catch {
            // Invalid product names fall back to the two default names.
          }
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (isMounted) setIsHydrated(true);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const addSale = useCallback(
    async (sale: Omit<Sale, 'id'>) => {
      const newSale: Sale = { ...sale, id: createSaleId() };
      const nextSales = [newSale, ...sales];
      await AsyncStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(nextSales));
      setSales(nextSales);
    },
    [sales],
  );

  const saveProducts = useCallback(async (nextProducts: Product[]) => {
    await AsyncStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(nextProducts));
    setProducts(nextProducts);
  }, []);

  const value = useMemo(
    () => ({ sales, products, isHydrated, addSale, saveProducts }),
    [addSale, isHydrated, products, sales, saveProducts],
  );

  return <SalesContext.Provider value={value}>{children}</SalesContext.Provider>;
}

export function useSales() {
  const context = useContext(SalesContext);
  if (!context) {
    throw new Error('useSales must be used inside SalesProvider');
  }
  return context;
}

export function getConfiguredProducts(products: Product[]) {
  return products.filter((product) => product.name.trim().length > 0);
}

export function getTodayIso() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDate(isoDate: string) {
  const [year, month, day] = isoDate.split('-');
  if (!year || !month || !day) return isoDate;
  return `${day}/${month}/${year}`;
}

export function isWithinLast30Days(isoDate: string) {
  const today = new Date(`${getTodayIso()}T00:00:00`);
  const date = new Date(`${isoDate}T00:00:00`);
  const daysAgo = new Date(today);
  daysAgo.setDate(today.getDate() - 29);
  return date >= daysAgo && date <= today;
}

export type ProductAnalysis = {
  totalUnits: number;
  averageDaily: number;
  projectedUnits: number;
  hasSales: boolean;
};

export function calculateProductAnalysis(productId: ProductId, sales: Sale[]): ProductAnalysis {
  const totalUnits = sales
    .filter((sale) => sale.productId === productId && isWithinLast30Days(sale.date))
    .reduce((sum, sale) => sum + sale.quantity, 0);
  const averageDaily = totalUnits / 30;

  return {
    totalUnits,
    averageDaily,
    projectedUnits: Math.round(averageDaily * 7),
    hasSales: totalUnits > 0,
  };
}