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
  origin?: 'test';
  testDatasetId?: string;
  productNameSnapshot?: string;
};

export const PRODUCTS: Product[] = [
  { id: 'product-1', name: 'Producto 1' },
  { id: 'product-2', name: 'Producto 2' },
  { id: 'product-3', name: '' },
  { id: 'product-4', name: '' },
  { id: 'product-5', name: '' },
];

const PRODUCT_IDS = new Set<ProductId>(PRODUCTS.map((product) => product.id));

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function isValidSale(value: unknown): value is Sale {
  if (!value || typeof value !== 'object') return false;
  const sale = value as Partial<Sale>;
  return (
    typeof sale.id === 'string' &&
    sale.id.trim().length > 0 &&
    typeof sale.productId === 'string' &&
    PRODUCT_IDS.has(sale.productId as ProductId) &&
    isValidIsoDate(sale.date) &&
    Number.isInteger(sale.quantity) &&
    (sale.quantity ?? 0) > 0 &&
    (sale.origin === undefined
      ? sale.testDatasetId === undefined && sale.productNameSnapshot === undefined
      : sale.origin === 'test' &&
        typeof sale.testDatasetId === 'string' &&
        sale.testDatasetId.trim().length > 0 &&
        typeof sale.productNameSnapshot === 'string' &&
        sale.productNameSnapshot.trim().length > 0)
  );
}

function parseStoredJson(raw: string, description: string) {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    throw new Error(`${description} tiene un formato dañado. No se modificó ningún dato guardado.`);
  }
}

export function parseStoredSales(raw: string | null): Sale[] {
  if (raw === null) return [];

  const parsed = parseStoredJson(raw, 'El historial de ventas');
  if (!Array.isArray(parsed) || !parsed.every(isValidSale)) {
    throw new Error(
      'Los registros guardados tienen datos que VentaPro no reconoce. No se modificaron para protegerlos.',
    );
  }

  const ids = new Set(parsed.map((sale) => sale.id));
  if (ids.size !== parsed.length) {
    throw new Error(
      'Hay identificadores repetidos en el historial guardado. No se modificó ningún registro.',
    );
  }

  return parsed;
}

export function parseStoredProducts(raw: string | null): Product[] {
  if (raw === null) return PRODUCTS;

  const parsed = parseStoredJson(raw, 'La configuración de productos');
  if (!Array.isArray(parsed)) {
    throw new Error('La configuración guardada de productos no tiene un formato válido.');
  }

  const names = new Map<ProductId, string>();
  for (const entry of parsed) {
    if (!entry || typeof entry !== 'object') {
      throw new Error('La configuración guardada de productos no tiene un formato válido.');
    }
    const product = entry as Partial<Product>;
    if (
      typeof product.id !== 'string' ||
      !PRODUCT_IDS.has(product.id as ProductId) ||
      typeof product.name !== 'string' ||
      names.has(product.id as ProductId)
    ) {
      throw new Error('La configuración guardada de productos no tiene un formato válido.');
    }
    names.set(product.id as ProductId, product.name.trim());
  }

  const migratedProducts = PRODUCTS.map((product) => ({
    ...product,
    name: names.get(product.id) ?? product.name,
  }));
  return migratedProducts.some((product) => product.name.length > 0) ? migratedProducts : PRODUCTS;
}

export function getConfiguredProducts(products: Product[]) {
  return products.filter((product) => product.name.trim().length > 0);
}

export function getProductDisplayName(productId: ProductId, products: Product[], sales: Sale[]) {
  const product = products.find((entry) => entry.id === productId);
  const configuredName = product?.name.trim() ?? '';
  const defaultName = `Producto ${productId.slice(-1)}`;
  const testName = sales.find(
    (sale) =>
      sale.productId === productId &&
      sale.origin === 'test' &&
      typeof sale.productNameSnapshot === 'string',
  )?.productNameSnapshot;

  if (!configuredName || configuredName === defaultName) {
    return testName?.trim() || configuredName || defaultName;
  }
  return configuredName;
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

export function isWithinLastNDays(isoDate: string, numberOfDays: number, todayIso = getTodayIso()) {
  if (!isValidIsoDate(isoDate) || !isValidIsoDate(todayIso) || numberOfDays <= 0) return false;
  const today = new Date(`${todayIso}T00:00:00`);
  const date = new Date(`${isoDate}T00:00:00`);
  const firstDay = new Date(today);
  firstDay.setDate(today.getDate() - (numberOfDays - 1));
  return date >= firstDay && date <= today;
}

export function isWithinLast30Days(isoDate: string, todayIso = getTodayIso()) {
  return isWithinLastNDays(isoDate, 30, todayIso);
}

export type ProductFilter = 'all' | ProductId;
export type PeriodFilter = 'all' | '7' | '30';

export function filterSales(
  sales: Sale[],
  productFilter: ProductFilter,
  periodFilter: PeriodFilter,
  todayIso = getTodayIso(),
) {
  return sales
    .filter((sale) => productFilter === 'all' || sale.productId === productFilter)
    .filter(
      (sale) =>
        periodFilter === 'all' || isWithinLastNDays(sale.date, Number(periodFilter), todayIso),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
}

export type ProductAnalysis = {
  totalUnits: number;
  averageDaily: number;
  projectedUnits: number;
  recordCount: number;
  hasSales: boolean;
};

export function calculateProductAnalysis(
  productId: ProductId,
  sales: Sale[],
  todayIso = getTodayIso(),
): ProductAnalysis {
  const productSales = sales.filter(
    (sale) => sale.productId === productId && isWithinLast30Days(sale.date, todayIso),
  );
  const totalUnits = productSales.reduce((sum, sale) => sum + sale.quantity, 0);
  const averageDaily = totalUnits / 30;

  return {
    totalUnits,
    averageDaily,
    projectedUnits: Math.round(averageDaily * 7),
    recordCount: productSales.length,
    hasSales: totalUnits > 0,
  };
}

export function parseSaleDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const [, day, month, year] = match;
  const isoDate = `${year}-${month}-${day}`;
  return isValidIsoDate(isoDate) ? isoDate : null;
}

export function addSaleToHistory(sales: Sale[], sale: Sale) {
  if (!isValidSale(sale)) throw new Error('La venta no tiene datos válidos.');
  if (sales.some((existingSale) => existingSale.id === sale.id)) {
    throw new Error('Ya existe una venta con ese identificador.');
  }
  return [sale, ...sales];
}

export function updateSaleInHistory(
  sales: Sale[],
  saleId: string,
  updates: Pick<Sale, 'productId' | 'date' | 'quantity' | 'productNameSnapshot'>,
) {
  const existingSale = sales.find((sale) => sale.id === saleId);
  if (!existingSale) throw new Error('No se encontró la venta que intentas editar.');
  const updatedSale = { ...existingSale, ...updates };
  if (existingSale.origin === 'test' && updates.productId !== existingSale.productId) {
    const nextProductName = updates.productNameSnapshot?.trim();
    if (!nextProductName) {
      throw new Error('Selecciona el nombre del producto para conservar la etiqueta de prueba.');
    }
    updatedSale.productNameSnapshot = nextProductName;
  }
  if (!isValidSale(updatedSale)) {
    throw new Error('Revisa el producto, la fecha y la cantidad antes de guardar.');
  }
  return sales.map((sale) => (sale.id === saleId ? updatedSale : sale));
}

export function deleteSaleFromHistory(sales: Sale[], saleId: string) {
  if (!sales.some((sale) => sale.id === saleId)) {
    throw new Error('No se encontró la venta que intentas eliminar.');
  }
  return sales.filter((sale) => sale.id !== saleId);
}
