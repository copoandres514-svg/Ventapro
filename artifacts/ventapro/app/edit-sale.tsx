import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  AppScreen,
  EmptyState,
  Field,
  LoadingState,
  PageHeader,
  ProductChoice,
  SectionLabel,
  StorageErrorNotice,
} from '@/components/Ui';
import {
  formatDate,
  getConfiguredProducts,
  getProductDisplayName,
  getTodayIso,
  parseSaleDate,
  type Product,
  type Sale,
  useSales,
} from '@/context/SalesContext';
import { useColors } from '@/hooks/useColors';

export default function EditSaleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sales, products, isHydrated, storageError, retryStorage } = useSales();
  const colors = useColors();
  const styles = makeStyles(colors);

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
        <PageHeader title="Editar venta" />
        <StorageErrorNotice message={storageError} onRetry={() => void retryStorage()} />
      </AppScreen>
    );
  }

  const sale = sales.find((entry) => entry.id === id);
  if (!sale) {
    return (
      <AppScreen>
        <PageHeader title="Editar venta" />
        <View style={styles.emptyWrap}>
          <EmptyState
            title="No se encontró el registro"
            description="Puede que esta venta ya no exista en el historial."
          />
          <ActionButton icon="arrow-left" label="Volver al historial" onPress={() => router.back()} />
        </View>
      </AppScreen>
    );
  }

  return <EditSaleForm key={sale.id} sale={sale} products={products} sales={sales} />;
}

function EditSaleForm({ sale, products, sales }: { sale: Sale; products: Product[]; sales: Sale[] }) {
  const colors = useColors();
  const styles = makeStyles(colors);
  const { updateSale } = useSales();
  const [productId, setProductId] = useState(sale.productId);
  const [date, setDate] = useState(() => formatDate(sale.date));
  const [quantity, setQuantity] = useState(String(sale.quantity));
  const [isSaving, setIsSaving] = useState(false);
  const configuredProducts = getConfiguredProducts(products);
  const displayProducts = configuredProducts.map((product) => ({
    ...product,
    name: getProductDisplayName(product.id, products, sales),
  }));
  const options = displayProducts.some((product) => product.id === sale.productId)
    ? displayProducts
    : [
        ...displayProducts,
        {
          id: sale.productId,
          name: getProductDisplayName(sale.productId, products, sales),
        },
      ];

  async function handleSave() {
    const parsedDate = parseSaleDate(date);
    const parsedQuantity = Number(quantity.replace(',', '.'));

    if (!parsedDate) {
      Alert.alert('Revisa la fecha', 'Usa una fecha válida en formato DD/MM/AAAA.');
      return;
    }
    if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      Alert.alert('Revisa la cantidad', 'Escribe un número entero mayor que cero.');
      return;
    }

    setIsSaving(true);
    try {
      await updateSale(sale.id, {
        productId,
        date: parsedDate,
        quantity: parsedQuantity,
        ...(sale.origin === 'test'
          ? { productNameSnapshot: getProductDisplayName(productId, products, sales) }
          : {}),
      });
      Alert.alert('Venta actualizada', 'Los cambios se guardaron correctamente.', [
        { text: 'Continuar', onPress: () => router.replace('/history') },
      ]);
    } catch (error) {
      Alert.alert(
        'No se pudo actualizar',
        error instanceof Error ? error.message : 'Intenta nuevamente.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <AppScreen>
      <PageHeader title="Editar venta" subtitle={`Registro del ${formatDate(sale.date)}`} />

      <View style={styles.form}>
        <View style={styles.fieldGroup}>
          <SectionLabel>Producto</SectionLabel>
          <View style={styles.productList}>
            {options.map((product) => (
              <ProductChoice
                key={product.id}
                name={product.name}
                selected={product.id === productId}
                onPress={() => setProductId(product.id)}
              />
            ))}
          </View>
        </View>

        <Field
          label="Fecha"
          hint="DD/MM/AAAA"
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          onChangeText={setDate}
          value={date}
        />

        <Field
          label="Cantidad vendida"
          hint="unidades"
          keyboardType="number-pad"
          onChangeText={setQuantity}
          placeholder="Ej. 12"
          value={quantity}
        />
      </View>

      <View style={styles.bottomAction}>
        <ActionButton
          disabled={isSaving}
          icon="check"
          label={isSaving ? 'Guardando…' : 'Guardar cambios'}
          onPress={() => void handleSave()}
        />
        <ActionButton
          disabled={isSaving}
          icon="x"
          label="Cancelar"
          onPress={() => router.back()}
          variant="secondary"
        />
        <Text style={styles.helper}>El registro original se conservará si no se guardan los cambios.</Text>
      </View>
    </AppScreen>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    loadingScreen: { alignItems: 'center', justifyContent: 'center' },
    emptyWrap: { gap: 16, marginTop: 30 },
    form: { gap: 27 },
    fieldGroup: { gap: 12 },
    productList: { gap: 10 },
    bottomAction: { gap: 11, marginTop: 34 },
    helper: {
      color: colors.mutedForeground,
      fontFamily: 'Inter_400Regular',
      fontSize: 12,
      lineHeight: 17,
      textAlign: 'center',
    },
  });
}
