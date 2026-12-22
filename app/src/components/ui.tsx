import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const colors = {
  accent: '#C8102E',
  accentSoft: '#FBE9EC',
  ink: '#1A1A1A',
  quiet: '#5F6368',
  line: '#DADCE0',
  bg: '#FFFFFF',
  warnBg: '#FFF4E5',
  warnInk: '#8A4B00',
  okBg: '#E8F5E9',
  okInk: '#1B5E20',
};

export function Screen({ children, scroll = true, footer }: { children: ReactNode; scroll?: boolean; footer?: ReactNode }) {
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1 }]}>{children}</View>
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export function Title({ children }: { children: ReactNode }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Body({ children, quiet }: { children: ReactNode; quiet?: boolean }) {
  return <Text style={[styles.body, quiet && { color: colors.quiet }]}>{children}</Text>;
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Button({
  title, onPress, kind = 'primary', disabled, busy, style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'big';
  disabled?: boolean;
  busy?: boolean;
  style?: ViewStyle;
}) {
  const primary = kind !== 'secondary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!busy }}
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        styles.button,
        kind === 'big' && styles.bigButton,
        primary ? styles.primary : styles.secondary,
        (disabled || busy) && { opacity: 0.45 },
        pressed && { opacity: 0.8 },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={primary ? '#fff' : colors.accent} />
      ) : (
        <Text style={[styles.buttonText, kind === 'big' && styles.bigText, !primary && { color: colors.accent }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, style, ...rest } = props;
  return (
    <View style={{ marginBottom: 16 }}>
      <Label>{label}</Label>
      <TextInput placeholderTextColor={colors.quiet} style={[styles.input, style]} {...rest} />
    </View>
  );
}

export function Checkbox({ checked, onToggle, label }: { checked: boolean; onToggle: () => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onToggle}
      style={styles.checkRow}
    >
      <View style={[styles.checkBox, checked && { backgroundColor: colors.accent, borderColor: colors.accent }]}>
        {checked ? <Text style={styles.checkMark}>✓</Text> : null}
      </View>
      <Text style={[styles.body, { flex: 1 }]}>{label}</Text>
    </Pressable>
  );
}

export function Notice({ children, tone = 'warn' }: { children: ReactNode; tone?: 'warn' | 'ok' | 'error' }) {
  const bg = tone === 'ok' ? colors.okBg : tone === 'error' ? colors.accentSoft : colors.warnBg;
  const fg = tone === 'ok' ? colors.okInk : tone === 'error' ? colors.accent : colors.warnInk;
  return (
    <View style={[styles.notice, { backgroundColor: bg }]}>
      <Text style={{ color: fg, fontSize: 15, lineHeight: 21 }}>{children}</Text>
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && { backgroundColor: colors.accent, borderColor: colors.accent }]}
    >
      <Text style={[styles.chipText, selected && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 32 },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, borderTopWidth: 1, borderTopColor: colors.line, gap: 10 },
  title: { fontSize: 24, fontWeight: '700', color: colors.ink, marginBottom: 12 },
  body: { fontSize: 16, lineHeight: 23, color: colors.ink, marginBottom: 8 },
  label: { fontSize: 13, fontWeight: '600', color: colors.quiet, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4 },
  button: { minHeight: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  bigButton: { minHeight: 88, borderRadius: 16 },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.bg, borderWidth: 1.5, borderColor: colors.accent },
  buttonText: { color: '#fff', fontSize: 17, fontWeight: '600' },
  bigText: { fontSize: 22, fontWeight: '700' },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, fontSize: 16, color: colors.ink },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginVertical: 8 },
  checkBox: { width: 26, height: 26, borderRadius: 6, borderWidth: 2, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkMark: { color: '#fff', fontWeight: '700', fontSize: 16 },
  notice: { borderRadius: 10, padding: 12, marginVertical: 8 },
  chip: { borderWidth: 1.5, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, marginBottom: 8 },
  chipText: { fontSize: 16, color: colors.ink },
});
