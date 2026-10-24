import {
  isValidSale,
  parseStoredProducts,
  parseStoredSales,
  type Product,
  type Sale,
} from './salesModel.ts';

export const SALES_STORAGE_KEY = '@ventapro/sales';
export const PRODUCTS_STORAGE_KEY = '@ventapro/products';
export const TEST_IMPORT_BACKUP_PREFIX = '@ventapro/backups/test-import';

export type KeyValueStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
};

export type TestSalesImportResult = {
  sales: Sale[];
  importedCount: number;
  skippedCount: number;
  previousSalesCount: number;
  backupKey: string | null;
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

function testRowKey(sale: Sale) {
  return `${sale.testDatasetId}|${sale.date}|${sale.productId}`;
}

export async function backupAndImportTestSales(
  storage: KeyValueStorage,
  fixture: Sale[],
): Promise<TestSalesImportResult> {
  if (fixture.length === 0 || !fixture.every(isValidSale)) {
    throw new Error('El conjunto de prueba está vacío o contiene filas inválidas.');
  }

  const datasetIds = new Set(fixture.map((sale) => sale.testDatasetId));
  const fixtureIds = new Set(fixture.map((sale) => sale.id));
  const fixtureRows = new Set(fixture.map(testRowKey));
  if (datasetIds.size !== 1 || fixtureIds.size !== fixture.length || fixtureRows.size !== fixture.length) {
    throw new Error('El conjunto de prueba contiene identificadores o filas repetidas.');
  }

  const [salesRaw, productsRaw] = await Promise.all([
    storage.getItem(SALES_STORAGE_KEY),
    storage.getItem(PRODUCTS_STORAGE_KEY),
  ]);
  const currentSales = parseStoredSales(salesRaw);
  const currentProducts = parseStoredProducts(productsRaw);
  const datasetId = fixture[0].testDatasetId;
  const existingById = new Map(currentSales.map((sale) => [sale.id, sale]));
  const existingTestRows = new Set(
    currentSales
      .filter((sale) => sale.origin === 'test' && sale.testDatasetId === datasetId)
      .map(testRowKey),
  );
  const additions: Sale[] = [];

  for (const candidate of fixture) {
    const existingWithId = existingById.get(candidate.id);
    if (existingWithId) {
      if (existingWithId.origin !== 'test' || existingWithId.testDatasetId !== datasetId) {
        throw new Error(
          'Una venta existente usa el mismo identificador que una fila de prueba. No se modificó ningún dato.',
        );
      }
      continue;
    }

    const rowKey = testRowKey(candidate);
    if (existingTestRows.has(rowKey)) continue;
    additions.push(candidate);
    existingTestRows.add(rowKey);
  }

  const skippedCount = fixture.length - additions.length;
  if (additions.length === 0) {
    return {
      sales: currentSales,
      importedCount: 0,
      skippedCount,
      previousSalesCount: currentSales.length,
      backupKey: null,
    };
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupBaseKey = `${TEST_IMPORT_BACKUP_PREFIX}/${datasetId}/${timestamp}`;
  let backupKey = backupBaseKey;
  let suffix = 1;
  while ((await storage.getItem(backupKey)) !== null) {
    backupKey = `${backupBaseKey}-${suffix}`;
    suffix += 1;
  }

  const backupValue = JSON.stringify({
    version: 1,
    purpose: 'Verified snapshot before importing VentaPro test sales',
    datasetId,
    createdAt: new Date().toISOString(),
    salesKey: SALES_STORAGE_KEY,
    productsKey: PRODUCTS_STORAGE_KEY,
    salesRaw,
    productsRaw,
    salesCount: currentSales.length,
    productCount: currentProducts.length,
  });

  await storage.setItem(backupKey, backupValue);
  if ((await storage.getItem(backupKey)) !== backupValue) {
    throw new Error('No se pudo verificar la copia de seguridad. No se añadieron ventas.');
  }

  const nextSales = [...currentSales, ...additions];
  const nextSalesRaw = JSON.stringify(nextSales);
  try {
    await storage.setItem(SALES_STORAGE_KEY, nextSalesRaw);
    if ((await storage.getItem(SALES_STORAGE_KEY)) !== nextSalesRaw) {
      throw new Error('El contenido leído no coincide con el contenido importado.');
    }
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Error de lectura o escritura.';
    throw new Error(
      `No se pudo verificar la importación (${detail}). La copia anterior está en ${backupKey}.`,
    );
  }

  return {
    sales: nextSales,
    importedCount: additions.length,
    skippedCount,
    previousSalesCount: currentSales.length,
    backupKey,
  };
}
