import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '@/hooks/useColors';

export function AppScreen({
  children,
  scroll = true,
  contentStyle,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  contentStyle?: ViewStyle;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const styles = makeStyles(colors);
  const paddingTop = Platform.OS === 'web' ? 67 : insets.top + 16;
  const paddingBottom = Platform.OS === 'web' ? 34 : insets.bottom + 24;

  const content = (
    <View style={[styles.screenContent, { paddingTop, paddingBottom }, contentStyle]}>
      {children}
    </View>
  );

  return (
    <View style={styles.screen}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </View>
  );
}

export function BrandMark() {
  const colors = useColors();
  return (
    <View style={[stylesStatic.brandMark, { backgroundColor: colors.primary }]}>
      <Feather name="check" size={19} color={colors.primaryForeground} strokeWidth={3} />
    </View>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const colors = useColors();
  const styles = makeStyles(colors);
  return (
    <View style={styles.pageHeader}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        onPress={() => router.back()}
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
      >
        <Feather name="arrow-left" size={21} color={colors.foreground} />
      </Pressable>
      <View style={styles.pageHeaderCopy}>
        <Text style={styles.pageTitle}>{title}</Text>
        {subtitle ? <Text style={styles.pageSubtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

export function ActionButton({
  label,
  icon,
  onPress,
  variant = 'primary',
  disabled = false,
}: {
  label: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}) {
  const colors = useColors();
  const styles = makeStyles(colors);
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        isPrimary ? styles.primaryButton : styles.secondaryButton,
        disabled && styles.disabledButton,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Feather
        name={icon}
        size={20}
        color={isPrimary ? colors.primaryForeground : colors.primary}
        strokeWidth={2.3}
      />
      <Text style={isPrimary ? styles.primaryButtonText : styles.secondaryButtonText}>{label}</Text>
    </Pressable>
  );
}

export function ProductChoice({
  name,
  selected,
  onPress,
}: {
  name: string;
  selected: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  const styles = makeStyles(colors);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.productChoice,
        selected && styles.productChoiceSelected,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.radio, selected && styles.radioSelected]}>
        {selected ? <View style={styles.radioDot} /> : null}
      </View>
      <Text style={[styles.productChoiceText, selected && styles.productChoiceTextSelected]}>
        {name}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  ...inputProps
}: TextInputProps & { label: string; hint?: string }) {
  const colors = useColors();
  const styles = makeStyles(colors);
  return (
    <View style={styles.field}>
      <View style={styles.fieldLabelRow}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
      </View>
      <TextInput
        placeholderTextColor={colors.mutedForeground}
        {...inputProps}
        style={[styles.input, inputProps.editable === false && styles.inputDisabled]}
      />
    </View>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  const styles = makeStyles(colors);
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function EmptyState({ title, description }: { title: string; description: string }) {
  const colors = useColors();
  const styles = makeStyles(colors);
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Feather name="clipboard" size={24} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyDescription}>{description}</Text>
    </View>
  );
}

export function LoadingState() {
  const colors = useColors();
  return <ActivityIndicator color={colors.primary} size="small" />;
}

export function StorageErrorNotice({
  message,
  onRetry,
  retrying = false,
}: {
  message: string;
  onRetry: () => void;
  retrying?: boolean;
}) {
  const colors = useColors();
  const styles = makeStyles(colors);
  return (
    <View style={styles.storageError}>
      <View style={styles.storageErrorHeading}>
        <Feather name="alert-triangle" size={19} color={colors.destructive} />
        <Text style={styles.storageErrorTitle}>No se pudieron cargar los datos</Text>
      </View>
      <Text style={styles.storageErrorMessage}>{message}</Text>
      <Text style={styles.storageErrorHint}>
        No se han cambiado ni sobrescrito los registros guardados.
      </Text>
      <ActionButton
        disabled={retrying}
        icon="refresh-cw"
        label={retrying ? 'Reintentando…' : 'Reintentar lectura'}
        onPress={onRetry}
        variant="secondary"
      />
    </View>
  );
}

const stylesStatic = StyleSheet.create({
  brandMark: {
    alignItems: 'center',
    borderRadius: 12,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
});

function makeStyles(colors: ReturnType<typeof useColors>) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    scrollContent: { flexGrow: 1 },
    screenContent: { flexGrow: 1, paddingHorizontal: 20 },
    pageHeader: { alignItems: 'center', flexDirection: 'row', gap: 12, marginBottom: 26 },
    backButton: {
      alignItems: 'center',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 12,
      borderWidth: 1,
      height: 42,
      justifyContent: 'center',
      width: 42,
    },
    pageHeaderCopy: { flex: 1 },
    pageTitle: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 26, letterSpacing: -0.5 },
    pageSubtitle: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 14, marginTop: 4 },
    pressed: { opacity: 0.72, transform: [{ scale: 0.98 }] },
    actionButton: {
      alignItems: 'center',
      borderRadius: 15,
      flexDirection: 'row',
      gap: 11,
      justifyContent: 'center',
      minHeight: 56,
      paddingHorizontal: 18,
    },
    primaryButton: { backgroundColor: colors.primary },
    secondaryButton: { backgroundColor: colors.secondary },
    disabledButton: { opacity: 0.5 },
    primaryButtonText: { color: colors.primaryForeground, fontFamily: 'Inter_600SemiBold', fontSize: 16 },
    secondaryButtonText: { color: colors.secondaryForeground, fontFamily: 'Inter_600SemiBold', fontSize: 16 },
    productChoice: {
      alignItems: 'center',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 12,
      minHeight: 58,
      paddingHorizontal: 16,
    },
    productChoiceSelected: { backgroundColor: colors.secondary, borderColor: colors.primary },
    productChoiceText: { color: colors.foreground, fontFamily: 'Inter_500Medium', fontSize: 16 },
    productChoiceTextSelected: { color: colors.secondaryForeground, fontFamily: 'Inter_600SemiBold' },
    radio: {
      alignItems: 'center',
      borderColor: colors.input,
      borderRadius: 10,
      borderWidth: 2,
      height: 20,
      justifyContent: 'center',
      width: 20,
    },
    radioSelected: { borderColor: colors.primary },
    radioDot: { backgroundColor: colors.primary, borderRadius: 5, height: 10, width: 10 },
    field: { gap: 9 },
    fieldLabelRow: { alignItems: 'baseline', flexDirection: 'row', justifyContent: 'space-between' },
    fieldLabel: { color: colors.foreground, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
    fieldHint: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 12 },
    input: {
      backgroundColor: colors.card,
      borderColor: colors.input,
      borderRadius: 13,
      borderWidth: 1,
      color: colors.foreground,
      fontFamily: 'Inter_500Medium',
      fontSize: 16,
      minHeight: 54,
      paddingHorizontal: 15,
    },
    inputDisabled: { backgroundColor: colors.muted, color: colors.mutedForeground },
    sectionLabel: {
      color: colors.mutedForeground,
      fontFamily: 'Inter_600SemiBold',
      fontSize: 12,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
    },
    emptyState: {
      alignItems: 'center',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderRadius: 18,
      borderWidth: 1,
      paddingHorizontal: 24,
      paddingVertical: 38,
    },
    emptyIcon: {
      alignItems: 'center',
      backgroundColor: colors.secondary,
      borderRadius: 18,
      height: 56,
      justifyContent: 'center',
      marginBottom: 16,
      width: 56,
    },
    emptyTitle: { color: colors.foreground, fontFamily: 'Inter_700Bold', fontSize: 17, textAlign: 'center' },
    emptyDescription: {
      color: colors.mutedForeground,
      fontFamily: 'Inter_400Regular',
      fontSize: 14,
      lineHeight: 21,
      marginTop: 7,
      maxWidth: 280,
      textAlign: 'center',
    },
    storageError: {
      backgroundColor: colors.card,
      borderColor: colors.destructive,
      borderRadius: 16,
      borderWidth: 1,
      gap: 12,
      padding: 17,
    },
    storageErrorHeading: { alignItems: 'center', flexDirection: 'row', gap: 9 },
    storageErrorTitle: { color: colors.foreground, flex: 1, fontFamily: 'Inter_700Bold', fontSize: 16 },
    storageErrorMessage: { color: colors.foreground, fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 20 },
    storageErrorHint: { color: colors.mutedForeground, fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 17 },
  });
}