import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { ActionButton, AppScreen, Field, PageHeader, ProductChoice, SectionLabel } from '@/components/Ui';
import { getTodayIso, useSales } from '@/context/SalesContext';
import { useColors } from '@/hooks/useColors';

function parseDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const [, day, month, year] = match;
  const isoDate = `${year}-${month}-${day}`;
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== Number(year) ||
    parsed.getMonth() + 1 !== Number(month) ||
    parsed.getDate() !== Number(day)
  ) {
    return null;
  }
  return isoDate;
}

export default function RegisterSaleScreen() {
  const colors = useColors();
  const styles = makeStyles(colors);
  const { products, addSale } = useSales();
  const [productId, setProductId] = useState(products[0].id);
  const [date, setDate] = useState(() => {
    const [year, month, day] = getTodayIso().split('-');
    return `${day}/${month}/${year}`;
  });
  const [quantity, setQuantity] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    const parsedDate = parseDate(date);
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
    await addSale({ productId, date: parsedDate, quantity: parsedQuantity });
    setIsSaving(false);
    router.replace('/history');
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
    form: { gap: 27 },
    fieldGroup: { gap: 12 },
    productList: { gap: 10 },
    bottomAction: { gap: 11, marginTop: 34 },
    helper: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 12, textAlign: 'center' },
  });
}