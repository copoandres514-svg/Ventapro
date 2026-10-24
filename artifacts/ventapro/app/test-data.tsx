import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  AppScreen,
  LoadingState,
  PageHeader,
  SectionLabel,
  StorageErrorNotice,
} from '@/components/Ui';
import { getProductDisplayName, useSales } from '@/context/SalesContext';
import {
  getPotentialTestSaleMatches,
  TEST_DATASET_ID,
  TEST_PRODUCT_NAMES,
  TEST_SALES_END_DATE,
  TEST_SALES_FIXTURE,
  TEST_SALES_START_DATE,
  getTestProductSetupErrors,
} from '@/context/testSalesFixture';
import { useColors } from '@/hooks/useColors';

function formatDate(isoDate: string) {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

export default function TestDataScreen() {
  const colors = useColors();
  const styles = makeStyles(colors);
  const {
    sales,
    products,
    isHydrated,
    storageError,
    retryStorage,
    importTestData,
  } = useSales();
  const [isImporting, setIsImporting] = useState(false);
  const [acknowledgedMatches, setAcknowledgedMatches] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const existingDatasetCount = sales.filter(
    (sale) => sale.origin === 'test' && sale.testDatasetId === TEST_DATASET_ID,
  ).length;
  const productSetupErrors = getTestProductSetupErrors(products);
  const possibleMatches = getPotentialTestSaleMatches(sales, TEST_SALES_FIXTURE);
  const alreadyImported = existingDatasetCount >= TEST_SALES_FIXTURE.length;

  async function handleImport() {
    setIsImporting(true);
    setErrorMessage(null);
    setResultMessage(null);
    try {
      const result = await importTestData();
      const backupMessage = result.backupKey
        ? `Copia verificada: ${result.backupKey}`
        : 'No se creó otra copia porque todas las filas ya estaban importadas.';
      setResultMessage(
        `Se añadieron ${result.importedCount} y se omitieron ${result.skippedCount} filas ya existentes. ` +
          `Se conservaron ${result.previousSalesCount} ventas. ${backupMessage}`,
      );
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudieron importar los datos.');
    } finally {
      setIsImporting(false);
    }
  }

  if (!isHydrated) {
    return (
      <AppScreen scroll={false} contentStyle={styles.loadingScreen}>
        <LoadingState />
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <PageHeader title="Datos de prueba" subtitle="Carga controlada para revisar historial y proyección." />

      {storageError ? (
        <StorageErrorNotice message={storageError} onRetry={() => void retryStorage()} />
      ) : (
        <>
          <View style={styles.notice}>
            <Feather name="info" size={19} color={colors.primary} />
            <Text style={styles.noticeText}>
              Estos registros están identificados como DATOS DE PRUEBA. Se añadirán a las ventas
              existentes y se podrán separar en Historial y Proyección.
            </Text>
          </View>

          <View style={styles.card}>
            <SectionLabel>Conjunto seleccionado</SectionLabel>
            <Text style={styles.title}>{TEST_SALES_FIXTURE.length} ventas · 21 días</Text>
            <Text style={styles.body}>
              {formatDate(TEST_SALES_START_DATE)}–{formatDate(TEST_SALES_END_DATE)} · cinco
              productos · primeras 21 jornadas de la tabla original.
            </Text>
            <View style={styles.productList}>
              {TEST_PRODUCT_NAMES.map((product) => (
                <Text key={product.id} style={styles.product}>
                  {product.name}
                </Text>
              ))}
            </View>
          </View>

          <View style={styles.card}>
            <SectionLabel>Antes de guardar</SectionLabel>
            <Text style={styles.body}>
              Hay {sales.length} ventas guardadas en este almacenamiento y {existingDatasetCount}{' '}
              filas de este conjunto. La app respaldará ventas y configuración, verificará la copia
              y después añadirá solo las filas que falten. No cambiará las ventas ni los nombres de
              productos actuales.
            </Text>
            <Text style={styles.body}>
              El respaldo se guarda localmente en AsyncStorage. La proyección conserva la fórmula
              vigente: total de los últimos 30 días ÷ 30 × 7.
            </Text>
          </View>

          {possibleMatches.length > 0 ? (
            <View style={styles.warning}>
              <Text style={styles.warningTitle}>
                {possibleMatches.length} posible{possibleMatches.length === 1 ? '' : 's'} coincidencia
                {possibleMatches.length === 1 ? '' : 's'}
              </Text>
              <Text style={styles.warningText}>
                Estas ventas existentes tienen el mismo producto, fecha y cantidad que una fila de
                prueba. Se conservarán sin cambios. Revisa si son ventas reales antes de continuar:
              </Text>
              {possibleMatches.map((sale) => (
                <Text key={sale.id} style={styles.warningText}>
                  {getProductDisplayName(sale.productId, products, sales)} · {formatDate(sale.date)} ·{' '}
                  {sale.quantity} unid.
                </Text>
              ))}
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: acknowledgedMatches }}
                onPress={() => setAcknowledgedMatches((checked) => !checked)}
                style={styles.acknowledgment}
              >
                <View style={[styles.checkbox, acknowledgedMatches && styles.checkboxChecked]}>
                  {acknowledgedMatches ? <Feather name="check" size={13} color={colors.primaryForeground} /> : null}
                </View>
                <Text style={styles.acknowledgmentText}>
                  Entiendo que la fila etiquetada como prueba puede coincidir con una venta real.
                </Text>
              </Pressable>
            </View>
          ) : null}

          {productSetupErrors.length > 0 ? (
            <View style={styles.warning}>
              <Text style={styles.warningTitle}>Revisa la configuración de productos</Text>
              {productSetupErrors.map((message) => (
                <Text key={message} style={styles.warningText}>
                  {message}
                </Text>
              ))}
              <Text style={styles.warningText}>
                No se modificará la configuración. Corrígela antes de importar para evitar asociar
                las cantidades con un producto equivocado.
              </Text>
              <ActionButton
                icon="settings"
                label="Revisar productos"
                onPress={() => router.push('/configure-products')}
                variant="secondary"
              />
            </View>
          ) : null}

          {errorMessage ? (
            <View style={styles.warning}>
              <Text style={styles.warningTitle}>No se completó la importación</Text>
              <Text style={styles.warningText}>{errorMessage}</Text>
            </View>
          ) : null}

          {resultMessage ? (
            <View style={styles.success}>
              <Text style={styles.successTitle}>Proceso terminado</Text>
              <Text style={styles.successText}>{resultMessage}</Text>
            </View>
          ) : null}

          <ActionButton
            disabled={
              isImporting ||
              productSetupErrors.length > 0 ||
              alreadyImported ||
              (possibleMatches.length > 0 && !acknowledgedMatches)
            }
            icon={alreadyImported ? 'check' : 'download'}
            label={
              isImporting
                ? 'Respaldando e importando…'
                : alreadyImported
                  ? 'Conjunto ya importado'
                  : `Respaldar e importar ${TEST_SALES_FIXTURE.length} registros`
            }
            onPress={() => void handleImport()}
          />
          <ActionButton
            disabled={isImporting}
            icon="arrow-left"
            label="Volver al historial"
            onPress={() => router.replace('/history')}
            variant="secondary"
          />
        </>
      )}
    </AppScreen>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    loadingScreen: { alignItems: 'center', justifyContent: 'center' },
    notice: {
      alignItems: 'flex-start',
      backgroundColor: colors.secondary,
      borderRadius: 14,
      flexDirection: 'row',
      gap: 11,
      padding: 15,
    },
    noticeText: {
      color: colors.secondaryForeground,
      flex: 1,
      fontFamily: 'Inter_400Regular',
      fontSize: 13,
      lineHeight: 19,
    },
    card: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 1,
      gap: 10,
      marginTop: 15,
      padding: 16,
    },
    title: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 18 },
    body: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
    productList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 3 },
    product: {
      backgroundColor: colors.secondary,
      borderRadius: 10,
      color: colors.secondaryForeground,
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
      overflow: 'hidden',
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    warning: {
      backgroundColor: colors.card,
      borderColor: colors.destructive,
      borderRadius: 15,
      borderWidth: 1,
      gap: 10,
      marginTop: 15,
      padding: 16,
    },
    warningTitle: { color: colors.destructive, fontFamily: 'Inter_700Bold', fontSize: 15 },
    warningText: { color: colors.foreground, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
    acknowledgment: { alignItems: 'flex-start', flexDirection: 'row', gap: 10, marginTop: 3 },
    checkbox: {
      alignItems: 'center',
      borderColor: colors.input,
      borderRadius: 5,
      borderWidth: 1,
      height: 20,
      justifyContent: 'center',
      width: 20,
    },
    checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
    acknowledgmentText: { color: colors.foreground, flex: 1, fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 18 },
    success: {
      backgroundColor: colors.secondary,
      borderRadius: 15,
      gap: 8,
      marginTop: 15,
      padding: 16,
    },
    successTitle: { color: colors.secondaryForeground, fontFamily: 'Inter_700Bold', fontSize: 15 },
    successText: { color: colors.secondaryForeground, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
  });
}
