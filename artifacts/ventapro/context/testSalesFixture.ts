import type { Product, ProductId, Sale } from './salesModel.ts';

export const TEST_DATASET_ID = 'ventapro-test-sales-2026-09-30-to-2026-10-20-v1';

export const TEST_PRODUCT_NAMES: readonly { id: ProductId; name: string }[] = [
  { id: 'product-1', name: 'Arroz' },
  { id: 'product-2', name: 'Aceite' },
  { id: 'product-3', name: 'Azúcar' },
  { id: 'product-4', name: 'Huevos' },
  { id: 'product-5', name: 'Café' },
];

export const TEST_SALES_START_DATE = '2026-09-30';
export const TEST_SALES_END_DATE = '2026-10-20';

// First 21 rows of the exact table supplied earlier: five products per day.
export const TEST_SALES_MATRIX = [
  [8, 6, 7, 12, 5],
  [9, 7, 8, 11, 6],
  [10, 5, 7, 13, 5],
  [8, 6, 9, 12, 7],
  [11, 8, 10, 14, 6],
  [9, 7, 8, 13, 7],
  [10, 6, 9, 15, 6],
  [12, 9, 11, 14, 8],
  [11, 7, 10, 13, 7],
  [10, 8, 9, 16, 8],
  [12, 9, 12, 15, 9],
  [13, 8, 11, 17, 8],
  [11, 10, 10, 16, 9],
  [12, 9, 12, 18, 8],
  [14, 8, 13, 17, 10],
  [13, 10, 12, 19, 9],
  [12, 11, 14, 18, 10],
  [14, 9, 13, 20, 9],
  [13, 10, 14, 19, 11],
  [15, 12, 15, 21, 10],
  [14, 11, 14, 20, 11],
] as const;

function dateForDay(dayIndex: number) {
  const [year, month, day] = TEST_SALES_START_DATE.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + dayIndex)).toISOString().slice(0, 10);
}

export const TEST_SALES_FIXTURE: Sale[] = TEST_SALES_MATRIX.flatMap((quantities, dayIndex) => {
  const date = dateForDay(dayIndex);
  return TEST_PRODUCT_NAMES.map((product, productIndex) => ({
    id: `test-${TEST_DATASET_ID}-${date}-${product.id}`,
    productId: product.id,
    date,
    quantity: quantities[productIndex],
    origin: 'test',
    testDatasetId: TEST_DATASET_ID,
    productNameSnapshot: product.name,
  }));
});

function normalizeProductName(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLocaleLowerCase();
}

export function getTestProductSetupErrors(products: Product[]) {
  return TEST_PRODUCT_NAMES.flatMap((expected) => {
    const configuredProduct = products.find((product) => product.id === expected.id);
    if (!configuredProduct) return [`Falta el espacio de producto ${expected.id.slice(-1)}.`];

    const configuredName = configuredProduct.name.trim();
    const placeholderName = `Producto ${expected.id.slice(-1)}`;
    if (
      !configuredName ||
      normalizeProductName(configuredName) === normalizeProductName(placeholderName) ||
      normalizeProductName(configuredName) === normalizeProductName(expected.name)
    ) {
      return [];
    }

    return [
      `${expected.id.slice(-1)} está configurado como «${configuredName}»; la tabla de prueba espera «${expected.name}». No se cambiará ese nombre.`,
    ];
  });
}

function saleSignature(sale: Sale) {
  return `${sale.productId}|${sale.date}|${sale.quantity}`;
}

export function getPotentialTestSaleMatches(existingSales: Sale[], fixture: Sale[]) {
  const fixtureSignatures = new Set(fixture.map(saleSignature));
  const datasetId = fixture[0]?.testDatasetId;
  return existingSales.filter(
    (sale) =>
      !(sale.origin === 'test' && sale.testDatasetId === datasetId) &&
      fixtureSignatures.has(saleSignature(sale)),
  );
}
