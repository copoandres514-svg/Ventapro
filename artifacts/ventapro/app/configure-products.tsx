import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { ActionButton, AppScreen, Field, LoadingState, PageHeader } from '@/components/Ui';
import { type Product, useSales } from '@/context/SalesContext';
import { useColors } from '@/hooks/useColors';

export default function ConfigureProductsScreen() {
  const { isHydrated, products } = useSales();

  if (!isHydrated) {
    return (
      <AppScreen scroll={false} contentStyle={stylesLoading.container}>
        <LoadingState />
      </AppScreen>
    );
  }

  return <ConfigureProductsForm products={products} />;
}

function ConfigureProductsForm({ products }: { products: Product[] }) {
  const colors = useColors();
  const styles = makeStyles(colors);
  const { saveProducts } = useSales();
  const [productOneName, setProductOneName] = useState(products[0].name);
  const [productTwoName, setProductTwoName] = useState(products[1].name);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    const nameOne = productOneName.trim();
    const nameTwo = productTwoName.trim();

    if (!nameOne || !nameTwo) {
      Alert.alert('Completa los nombres', 'Escribe un nombre para cada producto.');
      return;
    }

    setIsSaving(true);
    try {
      await saveProducts([
        { ...products[0], name: nameOne },
        { ...products[1], name: nameTwo },
      ]);
      setSaved(true);
    } catch {
      Alert.alert('No se pudo guardar', 'Intenta nuevamente para guardar los nombres.');
    } finally {
      setIsSaving(false);
    }
  }

  if (saved) {
    return (
      <AppScreen scroll={false} contentStyle={styles.successScreen}>
        <View style={styles.successCard}>
          <View style={styles.successIcon}>
            <Text style={styles.successCheck}>✓</Text>
          </View>
          <Text style={styles.successTitle}>Productos guardados</Text>
          <Text style={styles.successDescription}>
            Los nombres aparecerán automáticamente al registrar ventas y consultar tus registros.
          </Text>
          <View style={styles.nameSummary}>
            <Text style={styles.nameSummaryText}>{productOneName.trim()}</Text>
            <Text style={styles.nameSummaryDivider}>·</Text>
            <Text style={styles.nameSummaryText}>{productTwoName.trim()}</Text>
          </View>
        </View>
        <View style={styles.successActions}>
          <ActionButton icon="home" label="Volver al inicio" onPress={() => router.replace('/')} />
          <ActionButton
            icon="edit-3"
            label="Editar nombres"
            onPress={() => setSaved(false)}
            variant="secondary"
          />
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <PageHeader title="Configurar productos" subtitle="Define los dos productos de tu comercio." />

      <View style={styles.form}>
        <Field
          autoCapitalize="sentences"
          label="Producto 1"
          maxLength={40}
          onChangeText={setProductOneName}
          placeholder="Ej. Pan"
          value={productOneName}
        />
        <Field
          autoCapitalize="sentences"
          label="Producto 2"
          maxLength={40}
          onChangeText={setProductTwoName}
          placeholder="Ej. Café"
          value={productTwoName}
        />
      </View>

      <View style={styles.bottomAction}>
        <ActionButton
          disabled={isSaving}
          icon="check"
          label={isSaving ? 'Guardando…' : 'Guardar productos'}
          onPress={() => void handleSave()}
        />
        <Text style={styles.helper}>Los nombres se guardarán en este dispositivo.</Text>
      </View>
    </AppScreen>
  );
}

const stylesLoading = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
});

function makeStyles(colors: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    form: { gap: 22 },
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
    nameSummary: {
      alignItems: 'center',
      backgroundColor: colors.accent,
      borderRadius: 10,
      flexDirection: 'row',
      gap: 7,
      marginTop: 19,
      maxWidth: '100%',
      paddingHorizontal: 13,
      paddingVertical: 9,
    },
    nameSummaryText: { color: colors.accentForeground, flexShrink: 1, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    nameSummaryDivider: { color: colors.accentForeground, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
    successActions: { gap: 11, marginTop: 22 },
  });
}