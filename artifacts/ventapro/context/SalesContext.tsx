import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  addSaleToHistory,
  deleteSaleFromHistory,
  filterSales,
  getConfiguredProducts,
  getProductDisplayName,
  PRODUCTS,
  type Product,
  type ProductAnalysis,
  type ProductId,
  type Sale,
  updateSaleInHistory,
} from '@/context/salesModel';
import {
  backupAndImportTestSales,
  loadSalesData,
  saveProducts as persistProducts,
  saveSales,
  type TestSalesImportResult,
} from '@/context/salesRepository';
import { TEST_SALES_FIXTURE } from '@/context/testSalesFixture';

export {
  addSaleToHistory,
  calculateProductAnalysis,
  deleteSaleFromHistory,
  filterSales,
  formatDate,
  getConfiguredProducts,
  getProductDisplayName,
  getTodayIso,
  isWithinLast30Days,
  isWithinLastNDays,
  parseSaleDate,
  PRODUCTS,
  updateSaleInHistory,
} from '@/context/salesModel';
export type {
  PeriodFilter,
  Product,
  ProductAnalysis,
  ProductFilter,
  ProductId,
  Sale,
} from '@/context/salesModel';

type SalesContextValue = {
  sales: Sale[];
  products: Product[];
  isHydrated: boolean;
  storageError: string | null;
  retryStorage: () => Promise<void>;
  addSale: (sale: Omit<Sale, 'id'>) => Promise<void>;
  updateSale: (
    saleId: string,
    updates: Pick<Sale, 'productId' | 'date' | 'quantity' | 'productNameSnapshot'>,
  ) => Promise<void>;
  deleteSale: (saleId: string) => Promise<void>;
  saveProducts: (nextProducts: Product[]) => Promise<void>;
  importTestData: () => Promise<TestSalesImportResult>;
};

const SalesContext = createContext<SalesContextValue | null>(null);

function createSaleId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'No se pudieron leer los datos guardados.';
}

export function SalesProvider({ children }: { children: React.ReactNode }) {
  const [sales, setSales] = useState<Sale[]>([]);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [isHydrated, setIsHydrated] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const salesRef = useRef<Sale[]>([]);
  const isMountedRef = useRef(true);
  const salesMutationQueue = useRef<Promise<void>>(Promise.resolve());

  const retryStorage = useCallback(async () => {
    setIsHydrated(false);
    setStorageError(null);
    try {
      const { sales: nextSales, products: nextProducts } = await loadSalesData(AsyncStorage);
      if (!isMountedRef.current) return;
      salesRef.current = nextSales;
      setSales(nextSales);
      setProducts(nextProducts);
      setStorageError(null);
    } catch (error) {
      if (isMountedRef.current) setStorageError(getErrorMessage(error));
    } finally {
      if (isMountedRef.current) setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    void retryStorage();
    return () => {
      isMountedRef.current = false;
    };
  }, [retryStorage]);

  const persistSales = useCallback(
    (mutate: (currentSales: Sale[]) => Sale[]) => {
      const operation = salesMutationQueue.current.then(async () => {
        if (!isHydrated || storageError) {
          throw new Error('No se pueden cambiar ventas hasta confirmar que el historial se cargó correctamente.');
        }
        const nextSales = mutate(salesRef.current);
        await saveSales(AsyncStorage, nextSales);
        salesRef.current = nextSales;
        if (isMountedRef.current) setSales(nextSales);
      });
      salesMutationQueue.current = operation.catch(() => undefined);
      return operation;
    },
    [isHydrated, storageError],
  );

  const addSale = useCallback(
    async (sale: Omit<Sale, 'id'>) => {
      const newSale: Sale = { ...sale, id: createSaleId() };
      return persistSales((currentSales) => addSaleToHistory(currentSales, newSale));
    },
    [persistSales],
  );

  const updateSale = useCallback(
    async (
      saleId: string,
      updates: Pick<Sale, 'productId' | 'date' | 'quantity' | 'productNameSnapshot'>,
    ) => {
      return persistSales((currentSales) => {
        return updateSaleInHistory(currentSales, saleId, updates);
      });
    },
    [persistSales],
  );

  const deleteSale = useCallback(
    async (saleId: string) => {
      return persistSales((currentSales) => {
        return deleteSaleFromHistory(currentSales, saleId);
      });
    },
    [persistSales],
  );

  const importTestData = useCallback(() => {
    const operation = salesMutationQueue.current.then(async () => {
      if (!isHydrated || storageError) {
        throw new Error(
          'No se pueden importar datos hasta confirmar que el historial se cargó correctamente.',
        );
      }
      const result = await backupAndImportTestSales(AsyncStorage, TEST_SALES_FIXTURE);
      salesRef.current = result.sales;
      if (isMountedRef.current) setSales(result.sales);
      return result;
    });
    salesMutationQueue.current = operation.then(
      () => undefined,
      () => undefined,
    );
    return operation;
  }, [isHydrated, storageError]);

  const saveProducts = useCallback(
    async (nextProducts: Product[]) => {
      if (!isHydrated || storageError) {
        throw new Error('No se pueden guardar productos hasta confirmar el estado del almacenamiento.');
      }
      if (
        nextProducts.length !== PRODUCTS.length ||
        getConfiguredProducts(nextProducts).length === 0 ||
        new Set(nextProducts.map((product) => product.id)).size !== PRODUCTS.length
      ) {
        throw new Error('Configura al menos un producto y conserva los cinco espacios disponibles.');
      }
      await persistProducts(AsyncStorage, nextProducts);
      setProducts(nextProducts);
    },
    [isHydrated, storageError],
  );

  const value = useMemo(
    () => ({
      sales,
      products,
      isHydrated,
      storageError,
      retryStorage,
      addSale,
      updateSale,
      deleteSale,
      importTestData,
      saveProducts,
    }),
    [
      addSale,
      deleteSale,
      importTestData,
      isHydrated,
      products,
      retryStorage,
      sales,
      saveProducts,
      storageError,
      updateSale,
    ],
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
