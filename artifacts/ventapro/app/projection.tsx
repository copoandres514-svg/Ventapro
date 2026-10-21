import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppScreen, LoadingState, PageHeader, StorageErrorNotice } from '@/components/Ui';
import { calculateProductAnalysis, getConfiguredProducts, useSales } from '@/context/SalesContext';
import { useColors } from '@/hooks/useColors';

export default function ProjectionScreen() {
  const colors = useColors();
  const styles = makeStyles(colors);
  const {
    products: allProducts,
    sales,
    isHydrated,
    storageError,
    retryStorage,
  } = useSales();
  const products = getConfiguredProducts(allProducts);

  if (!isHydrated) {
    return (
      <AppScreen scroll={false} contentStyle={styles.loadingScreen}>
        <LoadingState />
      </AppScreen>
    );
  }

  if (storageError) {
    return (
      <AppScreen>
        <PageHeader title="Proyección" />
        <StorageErrorNotice message={storageError} onRetry={() => void retryStorage()} />
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <PageHeader title="Proyección" subtitle="Resumen de los últimos 30 días." />

      <View style={styles.infoBanner}>
        <View style={styles.infoIcon}>
          <Feather name="info" size={19} color={colors.primary} />
        </View>
        <Text style={styles.infoText}>
          Últimos 30 días calendario hasta hoy. Promedio móvil simple: total ÷ 30; proyección:
          promedio × 7, redondeada a unidades enteras. Es una estimación, no una garantía.
        </Text>
      </View>

      <View style={styles.cards}>
        {products.map((product) => {
          const analysis = calculateProductAnalysis(product.id, sales);

          return (
            <View key={product.id} style={styles.productCard}>
              <View style={styles.cardTop}>
                <View style={styles.productIcon}>
                  <Feather name="package" size={20} color={colors.primary} />
                </View>
                <Text style={styles.productTitle}>{product.name}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.metricRow}>
                <Metric label="Total · 30 días" value={`${analysis.totalUnits} unid.`} />
                <Metric
                  label="Promedio diario"
                  value={`${formatAverage(analysis.averageDaily)} unid.`}
                />
                <Metric
                  label="Próximos 7 días"
                  value={analysis.hasSales ? `${analysis.projectedUnits} unid.` : 'Pendiente'}
                  muted={!analysis.hasSales}
                />
              </View>
              <Text style={styles.dataNote}>
                {analysis.recordCount} {analysis.recordCount === 1 ? 'registro' : 'registros'} considerados.
              </Text>
              {analysis.hasSales ? (
                <View style={styles.purchaseRow}>
                  <Text style={styles.purchaseLabel}>Unidades sugeridas para comprar</Text>
                  <Text style={styles.purchaseValue}>{analysis.projectedUnits} unid.</Text>
                </View>
              ) : (
                <View style={styles.emptyAnalysis}>
                  <Feather name="clock" size={15} color={colors.mutedForeground} />
                  <Text style={styles.emptyAnalysisText}>
                    Sin ventas registradas en el periodo. Registra una venta para generar una estimación.
                  </Text>
                </View>
              )}
            </View>
          );
        })}
      </View>
    </AppScreen>
  );
}

function formatAverage(value: number) {
  return value.toFixed(1).replace('.', ',');
}

function Metric({ label, value, muted = false }: { label: string; value: string; muted?: boolean }) {
  const colors = useColors();
  const styles = makeStyles(colors);
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, muted && styles.metricValueMuted]}>{value}</Text>
    </View>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    loadingScreen: { alignItems: 'center', justifyContent: 'center' },
    infoBanner: {
      alignItems: 'center',
      backgroundColor: colors.secondary,
      borderRadius: 15,
      flexDirection: 'row',
      gap: 11,
      padding: 15,
    },
    infoIcon: {
      alignItems: 'center',
      backgroundColor: colors.card,
      borderRadius: 11,
      height: 38,
      justifyContent: 'center',
      width: 38,
    },
    infoText: { color: colors.secondaryForeground, flex: 1, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
    cards: { gap: 13, marginTop: 24 },
    productCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 18,
      borderWidth: 1,
      padding: 17,
    },
    cardTop: { alignItems: 'center', flexDirection: 'row', gap: 11 },
    productIcon: {
      alignItems: 'center',
      backgroundColor: colors.secondary,
      borderRadius: 11,
      height: 40,
      justifyContent: 'center',
      width: 40,
    },
    productTitle: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 17 },
    divider: { backgroundColor: colors.border, height: 1, marginVertical: 17 },
    metricRow: { flexDirection: 'row', gap: 8 },
    metric: { flex: 1 },
    metricLabel: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 16 },
    metricValue: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 17, marginTop: 5 },
    metricValueMuted: { color: colors.mutedForeground, fontFamily: 'Inter_600SemiBold', fontSize: 14, marginTop: 8 },
    dataNote: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 12 },
    purchaseRow: {
      alignItems: 'center',
      backgroundColor: colors.accent,
      borderRadius: 11,
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 17,
      paddingHorizontal: 12,
      paddingVertical: 11,
    },
    purchaseLabel: { color: colors.accentForeground, flex: 1, fontFamily: 'Inter_500Medium', fontSize: 12 },
    purchaseValue: { color: colors.accentForeground, fontFamily: 'Inter_700Bold', fontSize: 13 },
    emptyAnalysis: {
      alignItems: 'center',
      backgroundColor: colors.muted,
      borderRadius: 11,
      flexDirection: 'row',
      gap: 8,
      marginTop: 17,
      paddingHorizontal: 12,
      paddingVertical: 11,
    },
    emptyAnalysisText: { color: colors.mutedForeground, flex: 1, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17 },
  });
}