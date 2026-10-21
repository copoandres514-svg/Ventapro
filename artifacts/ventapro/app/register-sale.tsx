import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  AppScreen,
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
  getTodayIso,
  parseSaleDate,
  type ProductId,
  useSales,
} from '@/context/SalesContext';
import { useColors } from '@/hooks/useColors';

export default function RegisterSaleScreen() {
  const colors = useColors();
  const styles = makeStyles(colors);
  const {
    products: allProducts,
    addSale,
    isHydrated,
    storageError,
    retryStorage,
  } = useSales();
  const products = getConfiguredProducts(allProducts);
  const [productId, setProductId] = useState<ProductId | null>(null);
  const [date, setDate] = useState(() => {
    const [year, month, day] = getTodayIso().split('-');
    return `${day}/${month}/${year}`;
  });
  const [quantity, setQuantity] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savedSale, setSavedSale] = useState<{
    productId: ProductId;
    date: string;
    quantity: number;
  } | null>(null);

  async function handleSave() {
    if (!productId) {
      Alert.alert('Selecciona un producto', 'Elige uno de los productos configurados para continuar.');
      return;
    }

    const parsedDate = parseSaleDate(date);
    const parsedQuantity = Number(quantity.replace(',', '.'));

    if (!parsedDate) {
      Alert.alert('Revisa la fecha', 'Usa el formato DD/MM/AAAA.');
      return;
    }
    if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      Alert.alert('Revisa la cantidad', 'Escribe un número entero mayor que cero.');
      return;
    }

    setIsSaving(true);
    try {
      await addSale({ productId, date: parsedDate, quantity: parsedQuantity });
      setSavedSale({ productId, date: parsedDate, quantity: parsedQuantity });
    } catch {
      Alert.alert('No se pudo guardar', 'Intenta nuevamente para registrar la venta.');
    } finally {
      setIsSaving(false);
    }
  }

  if (savedSale) {
    const savedProduct = products.find((product) => product.id === savedSale.productId);
    return (
      <AppScreen scroll={false} contentStyle={styles.successScreen}>
        <View style={styles.successCard}>
          <View style={styles.successIcon}>
            <Text style={styles.successCheck}>✓</Text>
          </View>
          <Text style={styles.successTitle}>Venta registrada</Text>
          <Text style={styles.successDescription}>
            La venta de {savedProduct?.name ?? 'tu producto'} quedó guardada correctamente.
          </Text>
          <View style={styles.successSummary}>
            <Text style={styles.summaryText}>
              {formatDate(savedSale.date)} · {savedSale.quantity} {savedSale.quantity === 1 ? 'unidad' : 'unidades'}
            </Text>
          </View>
        </View>
        <View style={styles.successActions}>
          <ActionButton icon="home" label="Volver al inicio" onPress={() => router.replace('/')} />
          <ActionButton
            icon="list"
            label="Ver historial"
            onPress={() => router.replace('/history')}
            variant="secondary"
          />
        </View>
      </AppScreen>
    );
  }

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
        <PageHeader title="Registrar venta" />
        <StorageErrorNotice message={storageError} onRetry={() => void retryStorage()} />
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <PageHeader title="Registrar venta" subtitle="Guarda lo que vendiste hoy." />

      <View style={styles.form}>
        <View style={styles.fieldGroup}>
          <SectionLabel>Producto</SectionLabel>
          <View style={styles.productList}>
            {products.map((product) => (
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
          label={isSaving ? 'Guardando…' : 'Guardar venta'}
          onPress={() => void handleSave()}
        />
        <Text style={styles.helper}>La venta quedará guardada en este dispositivo.</Text>
      </View>
    </AppScreen>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    loadingScreen: { alignItems: 'center', justifyContent: 'center' },
    form: { gap: 27 },
    fieldGroup: { gap: 12 },
    productList: { gap: 10 },
    bottomAction: { gap: 11, marginTop: 34 },
    helper: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' },
    successScreen: { justifyContent: 'center' },
    successCard: {
      alignItems: 'center',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 20,
      borderWidth: 1,
      paddingHorizontal: 24,
      paddingVertical: 30,
    },
    successIcon: {
      alignItems: 'center',
      backgroundColor: colors.secondary,
      borderRadius: 30,
      height: 60,
      justifyContent: 'center',
      width: 60,
    },
    successCheck: { color: colors.primary, fontFamily: 'Inter_700Bold', fontSize: 30 },
    successTitle: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 22, marginTop: 17 },
    successDescription: {
      color: colors.mutedForeground,
      fontFamily: 'Inter_400Regular',
      fontSize: 14,
      lineHeight: 21,
      marginTop: 8,
      textAlign: 'center',
    },
    successSummary: { backgroundColor: colors.accent, borderRadius: 10, marginTop: 19, paddingHorizontal: 13, paddingVertical: 9 },
    summaryText: { color: colors.accentForeground, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    successActions: { gap: 11, marginTop: 22 },
  });
}