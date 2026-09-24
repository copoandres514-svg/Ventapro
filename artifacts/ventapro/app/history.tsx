import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ActionButton, AppScreen, EmptyState, PageHeader } from '@/components/Ui';
import { formatDate, useSales } from '@/context/SalesContext';
import { useColors } from '@/hooks/useColors';

export default function HistoryScreen() {
  const colors = useColors();
  const styles = makeStyles(colors);
  const { sales, products } = useSales();
  const productNames = useMemo(
    () =>
      new Map(
        products.map((product) => [
          product.id,
          product.name.trim() || `Producto ${product.id.slice(-1)}`,
        ]),
      ),
    [products],
  );

  return (
    <AppScreen>
      <PageHeader title="Historial" subtitle={`${sales.length} ${sales.length === 1 ? 'registro' : 'registros'}`} />

      {sales.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            title="Todavía no hay ventas"
            description="Registra tu primera venta para comenzar a construir tu historial."
          />
          <ActionButton
            icon="plus"
            label="Registrar venta"
            onPress={() => router.push('/register-sale')}
          />
        </View>
      ) : (
        <View style={styles.list}>
          <View style={styles.listHeader}>
            <Text style={styles.listHeaderText}>REGISTROS RECIENTES</Text>
            <Feather name="clock" size={15} color={colors.mutedForeground} />
          </View>
          {sales.map((sale) => (
            <View key={sale.id} style={styles.saleRow}>
              <View style={styles.dateBadge}>
                <Text style={styles.dateDay}>{sale.date.slice(-2)}</Text>
                <Text style={styles.dateMonth}>{sale.date.slice(5, 7)}</Text>
              </View>
              <View style={styles.saleCopy}>
                <Text style={styles.productName}>{productNames.get(sale.productId) ?? 'Producto'}</Text>
                <Text style={styles.saleDate}>{formatDate(sale.date)}</Text>
              </View>
              <View style={styles.quantity}>
                <Text style={styles.quantityValue}>{sale.quantity}</Text>
                <Text style={styles.quantityLabel}>unid.</Text>
              </View>
            </View>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Registrar otra venta"
            onPress={() => router.push('/register-sale')}
            style={({ pressed }) => [styles.addMore, pressed && styles.pressed]}
          >
            <Feather name="plus" size={18} color={colors.primary} />
            <Text style={styles.addMoreText}>Registrar otra venta</Text>
          </Pressable>
        </View>
      )}
    </AppScreen>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    emptyWrap: { gap: 16, marginTop: 30 },
    list: { gap: 10 },
    listHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
    listHeaderText: { color: colors.mutedForeground, fontFamily: 'Inter_700Bold', fontSize: 11, letterSpacing: 1 },
    saleRow: {
      alignItems: 'center',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 13,
      minHeight: 76,
      paddingHorizontal: 13,
    },
    dateBadge: {
      alignItems: 'center',
      backgroundColor: colors.secondary,
      borderRadius: 11,
      justifyContent: 'center',
      minHeight: 48,
      width: 48,
    },
    dateDay: { color: colors.secondaryForeground, fontFamily: 'Inter_700Bold', fontSize: 17, lineHeight: 19 },
    dateMonth: { color: colors.primary, fontFamily: 'Inter_600SemiBold', fontSize: 10, marginTop: 2 },
    saleCopy: { flex: 1 },
    productName: { color: colors.foreground, fontFamily: 'Inter_600SemiBold', fontSize: 15 },
    saleDate: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 4 },
    quantity: { alignItems: 'flex-end' },
    quantityValue: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 19 },
    quantityLabel: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 1 },
    addMore: { alignItems: 'center', flexDirection: 'row', gap: 7, justifyContent: 'center', paddingVertical: 14 },
    addMoreText: { color: colors.primary, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    pressed: { opacity: 0.7 },
  });
}