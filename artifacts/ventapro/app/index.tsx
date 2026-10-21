import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppScreen, BrandMark } from '@/components/Ui';
import { useColors } from '@/hooks/useColors';

export default function HomeScreen() {
  const colors = useColors();
  const styles = makeStyles(colors);

  return (
    <AppScreen>
      <View style={styles.brandRow}>
        <BrandMark />
        <Text style={styles.brandName}>VentaPro</Text>
      </View>

      <View style={styles.intro}>
        <Text style={styles.eyebrow}>CONTROL DIARIO</Text>
        <Text style={styles.title}>Ventas claras,{'\n'}cada día.</Text>
        <Text style={styles.description}>
          Registra tus ventas y conoce la proyección de tus productos.
        </Text>
      </View>

      <View style={styles.highlight}>
        <View style={styles.highlightIcon}>
          <Feather name="bar-chart-2" size={20} color={colors.accentForeground} />
        </View>
        <View style={styles.highlightCopy}>
          <Text style={styles.highlightTitle}>Tu negocio, en orden</Text>
          <Text style={styles.highlightText}>Solo necesitas registrar lo que vendiste hoy.</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <HomeAction
          icon="plus-circle"
          title="Registrar venta"
          description="Añade una venta de hoy"
          onPress={() => router.push('/register-sale')}
          primary
        />
        <HomeAction
          icon="list"
          title="Historial"
          description="Revisa tus últimos registros"
          onPress={() => router.push('/history')}
        />
        <HomeAction
          icon="trending-up"
          title="Proyección"
          description="Consulta el resumen de tus productos"
          onPress={() => router.push('/projection')}
        />
      </View>

      <Text style={styles.footerNote}>Hasta cinco productos. Una vista sencilla.</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Configurar productos"
        onPress={() => router.push('/configure-products')}
        style={({ pressed }) => [styles.settingsLink, pressed && styles.pressed]}
      >
        <Feather name="settings" size={15} color={colors.mutedForeground} />
        <Text style={styles.settingsText}>Configurar productos</Text>
      </Pressable>
    </AppScreen>
  );
}

function HomeAction({
  icon,
  title,
  description,
  onPress,
  primary = false,
}: {
  icon: React.ComponentProps<typeof Feather>['name'];
  title: string;
  description: string;
  onPress: () => void;
  primary?: boolean;
}) {
  const colors = useColors();
  const styles = makeStyles(colors);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.homeAction,
        primary && styles.homeActionPrimary,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.actionIcon, primary && styles.actionIconPrimary]}>
        <Feather name={icon} size={22} color={primary ? colors.primaryForeground : colors.primary} />
      </View>
      <View style={styles.actionCopy}>
        <Text style={[styles.actionTitle, primary && styles.actionTitlePrimary]}>{title}</Text>
        <Text style={[styles.actionDescription, primary && styles.actionDescriptionPrimary]}>
          {description}
        </Text>
      </View>
      <Feather
        name="arrow-up-right"
        size={20}
        color={primary ? colors.primaryForeground : colors.mutedForeground}
      />
    </Pressable>
  );
}

function makeStyles(colors: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    brandRow: { alignItems: 'center', flexDirection: 'row', gap: 11 },
    brandName: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 20, letterSpacing: -0.3 },
    intro: { marginTop: 52 },
    eyebrow: {
      color: colors.primary,
      fontFamily: 'Inter_700Bold',
      fontSize: 12,
      letterSpacing: 1.3,
    },
    title: {
      color: colors.foreground,
      fontFamily: 'Inter_700Bold',
      fontSize: 38,
      letterSpacing: -1.5,
      lineHeight: 44,
      marginTop: 11,
    },
    description: {
      color: colors.mutedForeground,
      fontFamily: 'Inter_400Regular',
      fontSize: 16,
      lineHeight: 24,
      marginTop: 14,
      maxWidth: 320,
    },
    highlight: {
      alignItems: 'center',
      backgroundColor: colors.accent,
      borderRadius: 16,
      flexDirection: 'row',
      gap: 12,
      marginTop: 32,
      padding: 15,
    },
    highlightIcon: {
      alignItems: 'center',
      backgroundColor: colors.card,
      borderRadius: 11,
      height: 40,
      justifyContent: 'center',
      width: 40,
    },
    highlightCopy: { flex: 1 },
    highlightTitle: { color: colors.accentForeground, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    highlightText: {
      color: colors.accentForeground,
      fontFamily: 'Inter_400Regular',
      fontSize: 12,
      lineHeight: 18,
      marginTop: 3,
      opacity: 0.8,
    },
    actions: { gap: 11, marginTop: 28 },
    homeAction: {
      alignItems: 'center',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 13,
      minHeight: 76,
      paddingHorizontal: 14,
    },
    homeActionPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
    actionIcon: {
      alignItems: 'center',
      backgroundColor: colors.secondary,
      borderRadius: 12,
      height: 46,
      justifyContent: 'center',
      width: 46,
    },
    actionIconPrimary: { backgroundColor: 'rgba(255,255,255,0.16)' },
    actionCopy: { flex: 1 },
    actionTitle: { color: colors.foreground, fontFamily: 'Inter_600SemiBold', fontSize: 16 },
    actionTitlePrimary: { color: colors.primaryForeground },
    actionDescription: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 13, marginTop: 4 },
    actionDescriptionPrimary: { color: colors.primaryForeground, opacity: 0.78 },
    pressed: { opacity: 0.76, transform: [{ scale: 0.985 }] },
    footerNote: {
      color: colors.mutedForeground,
      fontFamily: 'Inter_400Regular',
      fontSize: 12,
      marginTop: 32,
      textAlign: 'center',
    },
    settingsLink: { alignItems: 'center', flexDirection: 'row', gap: 6, justifyContent: 'center', marginTop: 17, padding: 7 },
    settingsText: { color: colors.mutedForeground, fontFamily: 'Inter_500Medium', fontSize: 13 },
  });
}