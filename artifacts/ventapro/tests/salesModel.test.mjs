import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addSaleToHistory,
  calculateProductAnalysis,
  deleteSaleFromHistory,
  filterSales,
  isWithinLast30Days,
  parseSaleDate,
  updateSaleInHistory,
} from '../context/salesModel.ts';
import {
  loadSalesData,
  PRODUCTS_STORAGE_KEY,
  saveProducts,
  saveSales,
  SALES_STORAGE_KEY,
} from '../context/salesRepository.ts';

const today = '2026-10-20';

function isoDaysAgo(daysAgo) {
  const date = new Date(`${today}T00:00:00`);
  date.setDate(date.getDate() - daysAgo);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

class MemoryStorage {
  values = new Map();
  writes = 0;

  async getItem(key) {
    return this.values.get(key) ?? null;
  }

  async setItem(key, value) {
    this.writes += 1;
    this.values.set(key, value);
  }
}

test('promedio móvil: 300 unidades en 30 días produce 10 diarias y 70 semanales', () => {
  const sales = Array.from({ length: 30 }, (_, index) => ({
    id: `rice-${index}`,
    productId: 'product-1',
    date: isoDaysAgo(29 - index),
    quantity: 10,
  }));
  sales.push({
    id: 'oil-1',
    productId: 'product-2',
    date: today,
    quantity: 5,
  });

  assert.deepEqual(calculateProductAnalysis('product-1', sales, today), {
    totalUnits: 300,
    averageDaily: 10,
    projectedUnits: 70,
    recordCount: 30,
    hasSales: true,
  });
  assert.equal(calculateProductAnalysis('product-2', sales, today).totalUnits, 5);
});

test('ventana de fechas incluye hoy y el día 30, excluye el día anterior y fechas futuras', () => {
  assert.equal(isWithinLast30Days(today, today), true);
  assert.equal(isWithinLast30Days(isoDaysAgo(29), today), true);
  assert.equal(isWithinLast30Days(isoDaysAgo(30), today), false);
  assert.equal(isWithinLast30Days('2026-10-21', today), false);
});

test('filtra historial por producto y periodo y ordena por fecha descendente', () => {
  const sales = [
    { id: 'old-rice', productId: 'product-1', date: isoDaysAgo(10), quantity: 1 },
    { id: 'today-oil', productId: 'product-2', date: today, quantity: 2 },
    { id: 'recent-rice', productId: 'product-1', date: isoDaysAgo(2), quantity: 3 },
    { id: 'outside-rice', productId: 'product-1', date: isoDaysAgo(35), quantity: 4 },
  ];

  assert.deepEqual(
    filterSales(sales, 'product-1', '7', today).map((sale) => sale.id),
    ['recent-rice'],
  );
  assert.deepEqual(
    filterSales(sales, 'all', 'all', today).map((sale) => sale.id),
    ['today-oil', 'recent-rice', 'old-rice', 'outside-rice'],
  );
});

test('el promedio mantiene 30 días como denominador cuando faltan días sin registros', () => {
  const sales = Array.from({ length: 15 }, (_, index) => ({
    id: `sale-${index}`,
    productId: 'product-1',
    date: isoDaysAgo(index * 2),
    quantity: 10,
  }));
  const result = calculateProductAnalysis('product-1', sales, today);

  assert.equal(result.totalUnits, 150);
  assert.equal(result.averageDaily, 5);
  assert.equal(result.projectedUnits, 35);
  assert.equal(result.recordCount, 15);
});

test('sin ventas en el periodo no genera proyección', () => {
  const result = calculateProductAnalysis('product-1', [], today);
  assert.deepEqual(result, {
    totalUnits: 0,
    averageDaily: 0,
    projectedUnits: 0,
    recordCount: 0,
    hasSales: false,
  });
});

test('valida fechas de formulario y rechaza fechas imposibles', () => {
  assert.equal(parseSaleDate('20/10/2026'), today);
  assert.equal(parseSaleDate('31/02/2026'), null);
  assert.equal(parseSaleDate('2026-10-20'), null);
});

test('crear, editar y eliminar una venta conserva los demás registros', () => {
  const first = {
    id: 'sale-1',
    productId: 'product-1',
    date: today,
    quantity: 4,
  };
  const second = {
    id: 'sale-2',
    productId: 'product-2',
    date: today,
    quantity: 9,
  };

  const created = addSaleToHistory([second], first);
  const edited = updateSaleInHistory(created, 'sale-1', {
    productId: 'product-3',
    date: isoDaysAgo(1),
    quantity: 12,
  });
  assert.deepEqual(edited[0], {
    ...first,
    productId: 'product-3',
    date: isoDaysAgo(1),
    quantity: 12,
  });
  assert.equal(edited[1].id, 'sale-2');
  assert.deepEqual(deleteSaleFromHistory(edited, 'sale-1'), [second]);
  assert.throws(() => updateSaleInHistory(edited, 'missing', first), /No se encontró/);
  assert.throws(() => deleteSaleFromHistory(edited, 'missing'), /No se encontró/);
});

test('rechaza fechas, productos y cantidades inválidas en altas y cambios', () => {
  const validSale = {
    id: 'valid',
    productId: 'product-1',
    date: today,
    quantity: 1,
  };
  assert.throws(() => addSaleToHistory([], { ...validSale, quantity: 0 }), /datos válidos/);
  assert.throws(() => addSaleToHistory([], { ...validSale, quantity: 1.5 }), /datos válidos/);
  assert.throws(() => addSaleToHistory([], { ...validSale, date: '2026-02-31' }), /datos válidos/);
  assert.throws(
    () => addSaleToHistory([], { ...validSale, productId: 'product-6' }),
    /datos válidos/,
  );
  assert.throws(
    () => updateSaleInHistory([validSale], validSale.id, { quantity: -2 }),
    /Revisa el producto/,
  );
});

test('AsyncStorage repository guarda y recarga CRUD usando almacenamiento aislado', async () => {
  const storage = new MemoryStorage();
  const sale = {
    id: 'isolated-sale-1',
    productId: 'product-1',
    date: today,
    quantity: 3,
  };
  const created = addSaleToHistory([], sale);
  await saveSales(storage, created);
  let loaded = await loadSalesData(storage);
  assert.deepEqual(loaded.sales, [sale]);

  const edited = updateSaleInHistory(loaded.sales, sale.id, { quantity: 7 });
  await saveSales(storage, edited);
  loaded = await loadSalesData(storage);
  assert.equal(loaded.sales[0].quantity, 7);

  const deleted = deleteSaleFromHistory(loaded.sales, sale.id);
  await saveSales(storage, deleted);
  loaded = await loadSalesData(storage);
  assert.deepEqual(loaded.sales, []);
  assert.ok(storage.writes >= 3);

  const namedProducts = [
    { id: 'product-1', name: 'Arroz' },
    { id: 'product-2', name: 'Aceite' },
    { id: 'product-3', name: 'Azúcar' },
    { id: 'product-4', name: 'Huevos' },
    { id: 'product-5', name: 'Café' },
  ];
  await saveProducts(storage, namedProducts);
  assert.equal((await loadSalesData(storage)).products[4].name, 'Café');
  assert.equal(await storage.getItem(SALES_STORAGE_KEY), JSON.stringify([]));
  assert.ok(await storage.getItem(PRODUCTS_STORAGE_KEY));
});

test('datos de almacenamiento inválidos no se reescriben durante la lectura', async () => {
  const storage = new MemoryStorage();
  const corruptValue = '[{"id":"bad","quantity":"many"}]';
  storage.values.set(SALES_STORAGE_KEY, corruptValue);

  await assert.rejects(loadSalesData(storage), /no reconoce/);
  assert.equal(storage.writes, 0);
  assert.equal(await storage.getItem(SALES_STORAGE_KEY), corruptValue);
});

test('JSON dañado muestra un error claro y conserva intacto el contenido original', async () => {
  const storage = new MemoryStorage();
  const corruptValue = '{not-json';
  storage.values.set(SALES_STORAGE_KEY, corruptValue);

  await assert.rejects(loadSalesData(storage), /formato dañado/);
  assert.equal(storage.writes, 0);
  assert.equal(await storage.getItem(SALES_STORAGE_KEY), corruptValue);
});

test('identificadores repetidos se informan sin descartar silenciosamente ventas', async () => {
  const storage = new MemoryStorage();
  const duplicate = {
    id: 'duplicate',
    productId: 'product-1',
    date: today,
    quantity: 1,
  };
  storage.values.set(SALES_STORAGE_KEY, JSON.stringify([duplicate, duplicate]));

  await assert.rejects(loadSalesData(storage), /identificadores repetidos/);
  assert.equal(storage.writes, 0);
});
