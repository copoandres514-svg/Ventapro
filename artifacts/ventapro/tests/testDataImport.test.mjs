import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateProductAnalysis,
  getProductDisplayName,
  PRODUCTS,
  updateSaleInHistory,
} from '../context/salesModel.ts';
import {
  backupAndImportTestSales,
  PRODUCTS_STORAGE_KEY,
  SALES_STORAGE_KEY,
  TEST_IMPORT_BACKUP_PREFIX,
} from '../context/salesRepository.ts';
import {
  getPotentialTestSaleMatches,
  getTestProductSetupErrors,
  TEST_DATASET_ID,
  TEST_PRODUCT_NAMES,
  TEST_SALES_END_DATE,
  TEST_SALES_FIXTURE,
  TEST_SALES_START_DATE,
} from '../context/testSalesFixture.ts';

const analysisDate = '2026-10-24';

class MemoryStorage {
  values = new Map();
  writes = [];
  failBackupWrite = false;

  async getItem(key) {
    return this.values.get(key) ?? null;
  }

  async setItem(key, value) {
    if (this.failBackupWrite && key.startsWith(TEST_IMPORT_BACKUP_PREFIX)) {
      throw new Error('Simulated backup write failure');
    }
    this.writes.push({ key, value });
    this.values.set(key, value);
  }
}

const namedProducts = TEST_PRODUCT_NAMES.map(({ id, name }) => ({ id, name }));

test('fixture uses 21 dates, five products, 105 unique test sales', () => {
  assert.equal(TEST_SALES_FIXTURE.length, 105);
  assert.equal(new Set(TEST_SALES_FIXTURE.map((sale) => sale.id)).size, 105);
  assert.equal(new Set(TEST_SALES_FIXTURE.map((sale) => sale.date)).size, 21);
  assert.equal(
    TEST_SALES_FIXTURE.reduce(
      (dateRange, sale) => ({
        min: sale.date < dateRange.min ? sale.date : dateRange.min,
        max: sale.date > dateRange.max ? sale.date : dateRange.max,
      }),
      { min: TEST_SALES_END_DATE, max: TEST_SALES_START_DATE },
    ).min,
    TEST_SALES_START_DATE,
  );
  assert.equal(
    TEST_SALES_FIXTURE.reduce(
      (dateRange, sale) => ({
        min: sale.date < dateRange.min ? sale.date : dateRange.min,
        max: sale.date > dateRange.max ? sale.date : dateRange.max,
      }),
      { min: TEST_SALES_END_DATE, max: TEST_SALES_START_DATE },
    ).max,
    TEST_SALES_END_DATE,
  );
  for (const product of TEST_PRODUCT_NAMES) {
    const productSales = TEST_SALES_FIXTURE.filter((sale) => sale.productId === product.id);
    assert.equal(productSales.length, 21);
    assert.ok(productSales.every((sale) => sale.origin === 'test'));
    assert.ok(productSales.every((sale) => sale.testDatasetId === TEST_DATASET_ID));
    assert.ok(productSales.every((sale) => sale.productNameSnapshot === product.name));
  }
});

test('fixture preserves the supplied quantities and the existing 30-day projection formula', () => {
  const expected = {
    'product-1': { total: 241, average: 241 / 30, projected: 56 },
    'product-2': { total: 176, average: 176 / 30, projected: 41 },
    'product-3': { total: 228, average: 228 / 30, projected: 53 },
    'product-4': { total: 333, average: 333 / 30, projected: 78 },
    'product-5': { total: 169, average: 169 / 30, projected: 39 },
  };

  for (const [productId, result] of Object.entries(expected)) {
    const analysis = calculateProductAnalysis(productId, TEST_SALES_FIXTURE, analysisDate);
    assert.equal(analysis.totalUnits, result.total);
    assert.equal(analysis.averageDaily, result.average);
    assert.equal(analysis.projectedUnits, result.projected);
    assert.equal(analysis.recordCount, 21);
  }
});

test('test product setup accepts default placeholders but blocks conflicting names', () => {
  assert.deepEqual(getTestProductSetupErrors(PRODUCTS), []);
  assert.deepEqual(getTestProductSetupErrors(namedProducts), []);

  const conflictingProducts = namedProducts.map((product) =>
    product.id === 'product-3' ? { ...product, name: 'Harina' } : product,
  );
  assert.match(getTestProductSetupErrors(conflictingProducts)[0], /espera «Azúcar»/);
});

test('potential matches are identified without treating the existing sale as test data', () => {
  const matchingRealSale = {
    id: 'real-match',
    productId: 'product-1',
    date: '2026-09-30',
    quantity: 8,
  };
  assert.deepEqual(
    getPotentialTestSaleMatches([matchingRealSale], TEST_SALES_FIXTURE),
    [matchingRealSale],
  );
});

test('test records show their saved product label and keep it accurate when edited', () => {
  const firstSale = TEST_SALES_FIXTURE[0];
  assert.equal(getProductDisplayName('product-1', PRODUCTS, [firstSale]), 'Arroz');

  const updated = updateSaleInHistory([firstSale], firstSale.id, {
    productId: 'product-2',
    date: '2026-10-01',
    quantity: 13,
    productNameSnapshot: 'Aceite',
  });
  assert.equal(updated[0].origin, 'test');
  assert.equal(updated[0].testDatasetId, TEST_DATASET_ID);
  assert.equal(updated[0].productNameSnapshot, 'Aceite');
  assert.equal(getProductDisplayName('product-2', PRODUCTS, updated), 'Aceite');
});

test('import verifies a backup, preserves four existing sales and product settings, and appends all test rows', async () => {
  const storage = new MemoryStorage();
  const existingSales = [
    { id: 'real-1', productId: 'product-1', date: '2026-09-30', quantity: 8 },
    { id: 'real-2', productId: 'product-2', date: '2026-10-02', quantity: 3 },
    { id: 'real-3', productId: 'product-3', date: '2026-10-10', quantity: 5 },
    { id: 'real-4', productId: 'product-5', date: '2026-10-20', quantity: 2 },
  ];
  const originalSalesRaw = JSON.stringify(existingSales);
  const originalProductsRaw = JSON.stringify(namedProducts);
  storage.values.set(SALES_STORAGE_KEY, originalSalesRaw);
  storage.values.set(PRODUCTS_STORAGE_KEY, originalProductsRaw);

  const result = await backupAndImportTestSales(storage, TEST_SALES_FIXTURE);

  assert.equal(result.importedCount, 105);
  assert.equal(result.skippedCount, 0);
  assert.equal(result.previousSalesCount, 4);
  assert.equal(result.sales.length, 109);
  assert.deepEqual(result.sales.slice(0, 4), existingSales);
  assert.equal(result.sales.filter((sale) => sale.origin === 'test').length, 105);
  assert.ok(result.backupKey?.startsWith(TEST_IMPORT_BACKUP_PREFIX));
  assert.equal(storage.writes.length, 2);
  assert.equal(await storage.getItem(PRODUCTS_STORAGE_KEY), originalProductsRaw);

  const backup = JSON.parse(await storage.getItem(result.backupKey));
  assert.equal(backup.salesRaw, originalSalesRaw);
  assert.equal(backup.productsRaw, originalProductsRaw);
  assert.equal(backup.salesCount, 4);
  assert.equal(await storage.getItem(SALES_STORAGE_KEY), JSON.stringify(result.sales));
});

test('reimport skips existing test rows and does not create another backup', async () => {
  const storage = new MemoryStorage();
  storage.values.set(SALES_STORAGE_KEY, JSON.stringify([]));

  const first = await backupAndImportTestSales(storage, TEST_SALES_FIXTURE);
  const writeCountAfterFirstImport = storage.writes.length;
  const second = await backupAndImportTestSales(storage, TEST_SALES_FIXTURE);

  assert.equal(first.importedCount, 105);
  assert.equal(second.importedCount, 0);
  assert.equal(second.skippedCount, 105);
  assert.equal(second.backupKey, null);
  assert.equal(storage.writes.length, writeCountAfterFirstImport);
  assert.equal(second.sales.length, 105);
});

test('backup failure prevents any sales write', async () => {
  const storage = new MemoryStorage();
  const currentSales = [{ id: 'keep', productId: 'product-1', date: analysisDate, quantity: 4 }];
  const currentSalesRaw = JSON.stringify(currentSales);
  storage.values.set(SALES_STORAGE_KEY, currentSalesRaw);
  storage.values.set(PRODUCTS_STORAGE_KEY, JSON.stringify(namedProducts));
  storage.failBackupWrite = true;

  await assert.rejects(
    backupAndImportTestSales(storage, TEST_SALES_FIXTURE),
    /Simulated backup write failure/,
  );
  assert.equal(await storage.getItem(SALES_STORAGE_KEY), currentSalesRaw);
  assert.equal(storage.writes.length, 0);
});

test('an ID collision with a non-test sale stops import without writing', async () => {
  const storage = new MemoryStorage();
  const conflictingSale = { ...TEST_SALES_FIXTURE[0], origin: undefined, testDatasetId: undefined, productNameSnapshot: undefined };
  storage.values.set(SALES_STORAGE_KEY, JSON.stringify([conflictingSale]));

  await assert.rejects(
    backupAndImportTestSales(storage, TEST_SALES_FIXTURE),
    /mismo identificador/,
  );
  assert.equal(storage.writes.length, 0);
  assert.equal(JSON.parse(await storage.getItem(SALES_STORAGE_KEY)).length, 1);
});
