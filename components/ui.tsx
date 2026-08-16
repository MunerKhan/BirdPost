import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import { colors } from '@/lib/theme';

export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return <View style={{ marginBottom: 18 }}><Text style={styles.title}>{title}</Text>{subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}</View>;
}

export function Field(props: TextInputProps & { label?: string }) {
  return <View style={{ gap: 7 }}>{props.label ? <Text style={styles.label}>{props.label}</Text> : null}<TextInput {...props} placeholderTextColor="#99A49D" style={[styles.input, props.multiline && styles.multiline, props.style]} /></View>;
}

export function Button({ title, onPress, disabled, variant = 'primary', busy }: { title: string; onPress: () => void; disabled?: boolean; variant?: 'primary' | 'secondary' | 'danger'; busy?: boolean }) {
  return <Pressable disabled={disabled || busy} onPress={onPress} style={({ pressed }) => [styles.button, variant === 'secondary' && styles.secondary, variant === 'danger' && styles.danger, (pressed || disabled || busy) && { opacity: 0.65 }]}>{busy ? <ActivityIndicator color={variant === 'secondary' ? colors.ink : colors.white} /> : <Text style={[styles.buttonText, variant === 'secondary' && { color: colors.ink }]}>{title}</Text>}</Pressable>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function EmptyState({ emoji, title, text }: { emoji: string; title: string; text: string }) {
  return <View style={styles.empty}><Text style={{ fontSize: 38 }}>{emoji}</Text><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyText}>{text}</Text></View>;
}

const styles = StyleSheet.create({
  title: { fontSize: 30, fontWeight: '800', color: colors.ink, letterSpacing: -0.7 },
  subtitle: { marginTop: 4, fontSize: 15, color: colors.muted },
  label: { fontSize: 13, fontWeight: '700', color: colors.ink },
  input: { minHeight: 48, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, borderRadius: 14, paddingHorizontal: 14, color: colors.ink, fontSize: 16 },
  multiline: { minHeight: 130, paddingTop: 14, textAlignVertical: 'top' },
  button: { minHeight: 50, borderRadius: 15, backgroundColor: colors.mossDark, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  secondary: { backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  danger: { backgroundColor: colors.danger },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  card: { backgroundColor: colors.paper, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 16 },
  empty: { alignItems: 'center', padding: 28, gap: 7 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: colors.ink },
  emptyText: { textAlign: 'center', lineHeight: 20, color: colors.muted },
});
