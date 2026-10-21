import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  AppScreen,
  Field,
  LoadingState,
  PageHeader,
  StorageErrorNotice,
} from '@/components/Ui';
import { type Product, useSales } from '@/context/SalesContext';
import { useColors } from '@/hooks/useColors';

export default function ConfigureProductsScreen() {
  const { isHydrated, products, storageError, retryStorage } = useSales();

  if (!isHydrated) {
    return (
      <AppScreen scroll={false} contentStyle={stylesLoading.container}>
        <LoadingState />
      </AppScreen>
    );
  }

  if (storageError) {
    return (
      <AppScreen>
        <PageHeader title="Configurar productos" />
        <StorageErrorNotice message={storageError} onRetry={() => void retryStorage()} />
      </AppScreen>
    );
  }

  return <ConfigureProductsForm products={products} />;
}

function ConfigureProductsForm({ products }: { products: Product[] }) {
  const colors = useColors();
  const styles = makeStyles(colors);
  const { saveProducts } = useSales();
  const [productNames, setProductNames] = useState(() => products.map((product) => product.name));
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    const trimmedNames = productNames.map((name) => name.trim());

    if (!trimmedNames.some(Boolean)) {
      Alert.alert('Configura al menos un producto', 'Escribe el nombre de uno o más productos.');
      return;
    }

    setIsSaving(true);
    try {
      await saveProducts(products.map((product, index) => ({ ...product, name: trimmedNames[index] })));
      setSaved(true);
    } catch {
      Alert.alert('No se pudo guardar', 'Intenta nuevamente para guardar los nombres.');
    } finally {
      setIsSaving(false);
    }
  }

  if (saved) {
    const savedNames = productNames.map((name) => name.trim()).filter(Boolean);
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
            <Text style={styles.nameSummaryText}>{savedNames.join(' · ')}</Text>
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
      <PageHeader title="Configurar productos" subtitle="Usa entre 1 y 5 productos para tu comercio." />

      <View style={styles.form}>
        {products.map((product, index) => (
          <Field
            key={product.id}
            autoCapitalize="sentences"
            label={`Producto ${index + 1}`}
            maxLength={40}
            onChangeText={(value) => {
              setProductNames((currentNames) => {
                const nextNames = [...currentNames];
                nextNames[index] = value;
                return nextNames;
              });
            }}
            placeholder={index < 2 ? (index === 0 ? 'Ej. Pan' : 'Ej. Café') : 'Opcional'}
            value={productNames[index]}
          />
        ))}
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
      backgroundColor: colors.accent,
      borderRadius: 10,
      marginTop: 19,
      maxWidth: '100%',
      paddingHorizontal: 13,
      paddingVertical: 9,
    },
    nameSummaryText: { color: colors.accentForeground, fontFamily: 'Inter_600SemiBold', fontSize: 13, textAlign: 'center' },
    successActions: { gap: 11, marginTop: 22 },
  });
}