import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppScreen, PageHeader } from '@/components/Ui';
import { getConfiguredProducts, isWithinLast30Days, useSales } from '@/context/SalesContext';
import { useColors } from '@/hooks/useColors';

export default function ProjectionScreen() {
  const colors = useColors();
  const styles = makeStyles(colors);
  const { products: allProducts, sales } = useSales();
  const products = getConfiguredProducts(allProducts);

  return (
    <AppScreen>
      <PageHeader title="Proyección" subtitle="Resumen de los últimos 30 días." />

      <View style={styles.infoBanner}>
        <View style={styles.infoIcon}>
          <Feather name="info" size={19} color={colors.primary} />
        </View>
        <Text style={styles.infoText}>
          La fórmula de proyección se añadirá en la siguiente versión. Tus ventas ya quedan listas para analizar.
        </Text>
      </View>

      <View style={styles.cards}>
        {products.map((product) => {
          const total = sales
            .filter((sale) => sale.productId === product.id && isWithinLast30Days(sale.date))
            .reduce((sum, sale) => sum + sale.quantity, 0);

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
                <Metric label="Últimos 30 días" value={`${total} unid.`} />
                <Metric label="Próximos 7 días" value="Pendiente" muted />
              </View>
              <View style={styles.purchaseRow}>
                <Text style={styles.purchaseLabel}>Cantidad sugerida para comprar</Text>
                <Text style={styles.purchaseValue}>Pendiente</Text>
              </View>
            </View>
          );
        })}
      </View>
    </AppScreen>
  );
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
    metricRow: { flexDirection: 'row', gap: 10 },
    metric: { flex: 1 },
    metricLabel: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17 },
    metricValue: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 20, marginTop: 4 },
    metricValueMuted: { color: colors.mutedForeground, fontFamily: 'Inter_600SemiBold', fontSize: 15, marginTop: 8 },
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
  });
}