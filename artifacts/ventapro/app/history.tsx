import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  AppScreen,
  EmptyState,
  LoadingState,
  PageHeader,
  SectionLabel,
  StorageErrorNotice,
} from '@/components/Ui';
import {
  filterSales,
  formatDate,
  getProductDisplayName,
  type PeriodFilter,
  type ProductFilter,
  type ProductId,
  useSales,
} from '@/context/SalesContext';
import { useColors } from '@/hooks/useColors';

export default function HistoryScreen() {
  const colors = useColors();
  const styles = makeStyles(colors);
  const { sales, products, deleteSale, isHydrated, storageError, retryStorage } = useSales();
  const [productFilter, setProductFilter] = useState<ProductFilter>('all');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'real' | 'test'>('all');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const productNames = useMemo(
    () =>
      new Map(
        products.map((product) => [
          product.id,
          getProductDisplayName(product.id, products, sales),
        ]),
      ),
    [products, sales],
  );
  const filteredSales = useMemo(
    () =>
      filterSales(sales, productFilter, periodFilter).filter((sale) => {
        if (sourceFilter === 'test') return sale.origin === 'test';
        if (sourceFilter === 'real') return sale.origin !== 'test';
        return true;
      }),
    [periodFilter, productFilter, sales, sourceFilter],
  );

  function confirmDelete() {
    if (!pendingDeleteId) return;
    const saleId = pendingDeleteId;
    setPendingDeleteId(null);
    void deleteSale(saleId).catch((error: unknown) => {
      Alert.alert(
        'No se pudo eliminar',
        error instanceof Error ? error.message : 'Intenta nuevamente.',
      );
    });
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
      <PageHeader
        title="Historial"
        subtitle={`${filteredSales.length} de ${sales.length} registros`}
      />
      <ActionButton
        disabled={!isHydrated || !!storageError}
        icon="download"
        label="Importar datos de prueba"
        onPress={() => router.push('/test-data')}
        variant="secondary"
      />

      {storageError ? (
        <StorageErrorNotice message={storageError} onRetry={() => void retryStorage()} />
      ) : sales.length === 0 ? (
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
        <View style={styles.content}>
          <View style={styles.filters}>
            <SectionLabel>Filtrar por producto</SectionLabel>
            <View style={styles.filterOptions}>
              <FilterChip
                label="Todos"
                selected={productFilter === 'all'}
                onPress={() => setProductFilter('all')}
              />
              {products.map((product) => (
                <FilterChip
                  key={product.id}
                  label={product.name.trim() || `Producto ${product.id.slice(-1)}`}
                  selected={productFilter === product.id}
                  onPress={() => setProductFilter(product.id)}
                />
              ))}
            </View>
            <SectionLabel>Periodo</SectionLabel>
            <View style={styles.filterOptions}>
              <FilterChip label="Todo" selected={periodFilter === 'all'} onPress={() => setPeriodFilter('all')} />
              <FilterChip label="7 días" selected={periodFilter === '7'} onPress={() => setPeriodFilter('7')} />
              <FilterChip label="30 días" selected={periodFilter === '30'} onPress={() => setPeriodFilter('30')} />
            </View>
            <SectionLabel>Origen</SectionLabel>
            <View style={styles.filterOptions}>
              <FilterChip label="Todos" selected={sourceFilter === 'all'} onPress={() => setSourceFilter('all')} />
              <FilterChip label="Ventas" selected={sourceFilter === 'real'} onPress={() => setSourceFilter('real')} />
              <FilterChip
                label="Datos de prueba"
                selected={sourceFilter === 'test'}
                onPress={() => setSourceFilter('test')}
              />
            </View>
          </View>

          {filteredSales.length === 0 ? (
            <View style={styles.noResults}>
              <Text style={styles.noResultsTitle}>No hay ventas en este filtro</Text>
              <Text style={styles.noResultsText}>Cambia el producto o el periodo para ver otros registros.</Text>
              <ActionButton
                icon="x"
                label="Quitar filtros"
                onPress={() => {
                  setProductFilter('all');
                  setPeriodFilter('all');
                }}
                variant="secondary"
              />
            </View>
          ) : (
            <View style={styles.list}>
              <View style={styles.listHeader}>
                <Text style={styles.listHeaderText}>REGISTROS RECIENTES</Text>
                <Feather name="clock" size={15} color={colors.mutedForeground} />
              </View>
              {filteredSales.map((sale) => (
                <View key={sale.id} style={styles.saleRow}>
                  <View style={styles.dateBadge}>
                    <Text style={styles.dateDay}>{sale.date.slice(-2)}</Text>
                    <Text style={styles.dateMonth}>{sale.date.slice(5, 7)}</Text>
                  </View>
                  <View style={styles.saleCopy}>
                    <Text style={styles.productName}>{productNames.get(sale.productId) ?? 'Producto'}</Text>
                    <Text style={styles.saleDate}>{formatDate(sale.date)}</Text>
                    {sale.origin === 'test' ? (
                      <View style={styles.testBadge}>
                        <Text style={styles.testBadgeText}>DATOS DE PRUEBA</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.saleActions}>
                    <View style={styles.quantity}>
                      <Text style={styles.quantityValue}>{sale.quantity}</Text>
                      <Text style={styles.quantityLabel}>unid.</Text>
                    </View>
                    <View style={styles.rowButtons}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Editar venta de ${productNames.get(sale.productId) ?? 'producto'}`}
                        onPress={() => router.push({ pathname: '/edit-sale', params: { id: sale.id } })}
                        style={({ pressed }) => [styles.rowAction, pressed && styles.pressed]}
                      >
                        <Feather name="edit-2" size={16} color={colors.primary} />
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Eliminar venta de ${productNames.get(sale.productId) ?? 'producto'}`}
                        onPress={() => setPendingDeleteId(sale.id)}
                        style={({ pressed }) => [styles.rowAction, pressed && styles.pressed]}
                      >
                        <Feather name="trash-2" size={16} color={colors.destructive} />
                      </Pressable>
                    </View>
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
        </View>
      )}
      <DeleteConfirmation
        visible={pendingDeleteId !== null}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={confirmDelete}
      />
    </AppScreen>
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  const styles = makeStyles(colors);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.filterChip,
        selected && styles.filterChipSelected,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function DeleteConfirmation({
  visible,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const colors = useColors();
  const styles = makeStyles(colors);
  return (
    <Modal
      animationType="fade"
      onRequestClose={onCancel}
      transparent
      visible={visible}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.confirmCard}>
          <Text style={styles.confirmTitle}>Eliminar venta</Text>
          <Text style={styles.confirmMessage}>
            Esta acción eliminará este registro del historial y no se puede deshacer.
          </Text>
          <View style={styles.confirmActions}>
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}
            >
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onConfirm}
              style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
            >
              <Text style={styles.deleteButtonText}>Eliminar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    loadingScreen: { alignItems: 'center', justifyContent: 'center' },
    emptyWrap: { gap: 16, marginTop: 30 },
    content: { gap: 19 },
    filters: { gap: 10 },
    filterOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 7 },
    filterChip: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 18,
      borderWidth: 1,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    filterChipSelected: { backgroundColor: colors.secondary, borderColor: colors.primary },
    filterChipText: { color: colors.mutedForeground, fontFamily: 'Inter_500Medium', fontSize: 12 },
    filterChipTextSelected: { color: colors.secondaryForeground, fontFamily: 'Inter_600SemiBold' },
    noResults: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 1,
      gap: 11,
      padding: 17,
    },
    noResultsTitle: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 16 },
    noResultsText: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19 },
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
      minHeight: 82,
      paddingHorizontal: 11,
      paddingVertical: 9,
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
    saleCopy: { flex: 1, minWidth: 65 },
    productName: { color: colors.foreground, fontFamily: 'Inter_600SemiBold', fontSize: 15 },
    saleDate: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 4 },
    testBadge: {
      alignSelf: 'flex-start',
      backgroundColor: colors.secondary,
      borderRadius: 7,
      marginTop: 5,
      paddingHorizontal: 7,
      paddingVertical: 3,
    },
    testBadgeText: { color: colors.secondaryForeground, fontFamily: 'Inter_700Bold', fontSize: 9, letterSpacing: 0.4 },
    saleActions: { alignItems: 'flex-end', gap: 5 },
    quantity: { alignItems: 'flex-end' },
    quantityValue: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 19 },
    quantityLabel: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 1 },
    rowButtons: { flexDirection: 'row', gap: 4 },
    rowAction: { alignItems: 'center', borderRadius: 8, justifyContent: 'center', minHeight: 32, minWidth: 32 },
    modalBackdrop: {
      alignItems: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.42)',
      flex: 1,
      justifyContent: 'center',
      padding: 24,
    },
    confirmCard: {
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 18,
      borderWidth: 1,
      gap: 12,
      maxWidth: 360,
      padding: 20,
      width: '100%',
    },
    confirmTitle: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 19 },
    confirmMessage: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 },
    confirmActions: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end', marginTop: 5 },
    cancelButton: {
      alignItems: 'center',
      backgroundColor: colors.secondary,
      borderRadius: 11,
      justifyContent: 'center',
      minHeight: 44,
      paddingHorizontal: 15,
    },
    cancelButtonText: { color: colors.secondaryForeground, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    deleteButton: {
      alignItems: 'center',
      backgroundColor: colors.destructive,
      borderRadius: 11,
      justifyContent: 'center',
      minHeight: 44,
      paddingHorizontal: 15,
    },
    deleteButtonText: { color: colors.destructiveForeground, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    addMore: { alignItems: 'center', flexDirection: 'row', gap: 7, justifyContent: 'center', paddingVertical: 14 },
    addMoreText: { color: colors.primary, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    pressed: { opacity: 0.7 },
  });
}