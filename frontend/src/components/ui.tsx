import React from 'react';
import { maskDate } from '../utils';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

export const colors = {
  bg: '#F2F4EF', card: '#FFFFFF', ink: '#1C2420', muted: '#66716A', line: '#DDE2DA',
  primary: '#1F4D3A', primarySoft: '#E1ECE5', warn: '#B7791F', warnSoft: '#FBF0DA', danger: '#B3372D', dangerSoft: '#F8E3E0',
};

export function Screen({ children, scroll = true, style }: { children: React.ReactNode; scroll?: boolean; style?: ViewStyle }) {
  if (!scroll) return <View style={[s.screen, style]}>{children}</View>;
  return <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={[s.screenPad, style]} keyboardShouldPersistTaps="handled">{children}</ScrollView>;
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, style }: {
  title: string; onPress: () => void; variant?: 'primary' | 'outline' | 'danger' | 'ghost'; loading?: boolean; disabled?: boolean; style?: ViewStyle;
}) {
  const v = variant;
  const bg = v === 'primary' ? colors.primary : v === 'danger' ? colors.danger : 'transparent';
  const fg = v === 'primary' || v === 'danger' ? '#fff' : v === 'outline' ? colors.primary : colors.muted;
  return (
    <Pressable onPress={onPress} disabled={disabled || loading}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: v === 'outline' ? colors.primary : bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Input({ label, ...p }: TextInputProps & { label?: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput placeholderTextColor="#9AA39D" {...p} style={[s.input, p.multiline && { height: 100, textAlignVertical: 'top' }, p.style]} />
    </View>
  );
}

export function DateInput({ label, value, onChangeText }: { label?: string; value: string; onChangeText: (t: string) => void }) {
  return <Input label={label} value={value} onChangeText={(t) => onChangeText(maskDate(t))} placeholder="dd/mm/aaaa" keyboardType="number-pad" maxLength={10} />;
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void }) {
  const Comp: any = onPress ? Pressable : View;
  return <Comp onPress={onPress} style={[s.card, style]}>{children}</Comp>;
}

export function Chips<T extends string>({ label, options, value, onChange, allowNone }: {
  label?: string; options: { value: T; label: string }[]; value?: T | ''; onChange: (v: T | '') => void; allowNone?: boolean;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {allowNone && <Chip text="Todos" active={!value} onPress={() => onChange('')} />}
        {options.map((o) => <Chip key={o.value} text={o.label} active={value === o.value} onPress={() => onChange(o.value)} />)}
      </ScrollView>
    </View>
  );
}
const Chip = ({ text, active, onPress }: { text: string; active: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
    <Text style={{ color: active ? '#fff' : colors.ink, fontWeight: '500' }}>{text}</Text>
  </Pressable>
);

export function Badge({ text, tone = 'ok' }: { text: string; tone?: 'ok' | 'warn' | 'danger' | 'neutral' }) {
  const m = { ok: [colors.primarySoft, colors.primary], warn: [colors.warnSoft, colors.warn], danger: [colors.dangerSoft, colors.danger], neutral: ['#ECEEEA', colors.muted] }[tone];
  return <View style={{ backgroundColor: m[0], paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, alignSelf: 'flex-start' }}><Text style={{ color: m[1], fontSize: 12, fontWeight: '600' }}>{text}</Text></View>;
}


// Seleção que expande e encolhe (como estado/cidade nos formulários): toca no campo, escolhe, fecha.
export function Select({ label, value, options, onChange, placeholder = 'Selecione', allowClear, clearLabel = 'Todos' }: {
  label?: string; value?: string | null; options: { value: string; label: string }[]; onChange: (v: string) => void;
  placeholder?: string; allowClear?: boolean; clearLabel?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [q, setQ] = React.useState('');
  const current = options.find((o) => o.value === value);
  const shown = options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase()));
  const pick = (v: string) => { onChange(v); setOpen(false); setQ(''); };
  const Item = ({ label: l, active, onPress, muted }: { label: string; active: boolean; onPress: () => void; muted?: boolean }) => (
    <Pressable onPress={onPress} style={({ pressed }) => [{ paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center' }, active && { backgroundColor: colors.primarySoft }, pressed && { opacity: 0.6 }]}>
      <Text style={{ flex: 1, fontSize: 16, color: muted ? colors.muted : colors.ink }}>{l}</Text>
      {active && <Text style={{ color: colors.primary, fontWeight: '800' }}>✓</Text>}
    </Pressable>
  );
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <Pressable onPress={() => setOpen((o) => !o)} style={[s.select, open && { borderColor: colors.primary }]}>
        <Text style={{ flex: 1, fontSize: 16, color: current ? colors.ink : '#9AA39D' }} numberOfLines={1}>{current?.label ?? placeholder}</Text>
        <Text style={{ color: colors.muted, marginLeft: 8 }}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open && (
        <View style={s.dropdown}>
          {options.length > 8 && <TextInput value={q} onChangeText={setQ} placeholder="Buscar…" placeholderTextColor="#9AA39D" style={s.search} />}
          <ScrollView style={{ maxHeight: 240 }} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {allowClear && <Item label={clearLabel} muted active={!value} onPress={() => pick('')} />}
            {shown.map((o) => <Item key={o.value} label={o.label} active={o.value === value} onPress={() => pick(o.value)} />)}
            {shown.length === 0 && <Text style={{ padding: 14, color: colors.muted }}>Nenhuma opção encontrada.</Text>}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

// Sanfona: o título fica sempre visível; o conteúdo abre e fecha ao tocar.
export function Accordion({ title, subtitle, children, defaultOpen = false }: { title: string; subtitle?: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <View style={[s.card, { padding: 0, overflow: 'hidden' }]}>
      <Pressable onPress={() => setOpen((o) => !o)} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', padding: 14 }, pressed && { opacity: 0.7 }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.ink }}>{title}</Text>
          {subtitle ? <Text style={{ color: colors.muted, marginTop: 2 }}>{subtitle}</Text> : null}
        </View>
        <Text style={{ fontSize: 18, color: colors.muted }}>{open ? '▾' : '▸'}</Text>
      </Pressable>
      {open && <View style={{ padding: 14, borderTopWidth: 1, borderTopColor: colors.line }}>{children}</View>}
    </View>
  );
}

export const SomenteLeitura = () => (
  <View style={s.center}><Text style={{ color: colors.muted, textAlign: 'center' }}>Seu perfil só permite consultar. Cadastrar e alterar dados é com os administradores.</Text></View>
);
export const Loading = () => <View style={s.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
export const Empty = ({ text }: { text: string }) => <View style={s.center}><Text style={{ color: colors.muted, textAlign: 'center' }}>{text}</Text></View>;
export const ErrorBox = ({ text, onRetry }: { text: string; onRetry?: () => void }) => (
  <View style={s.center}><Text style={{ color: colors.danger, textAlign: 'center', marginBottom: 12 }}>{text}</Text>{onRetry && <Button title="Tentar de novo" variant="outline" onPress={onRetry} />}</View>
);
export const SectionTitle = ({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, marginBottom: 10 }}>
    <Text style={s.h2}>{children}</Text>{right}
  </View>
);
export const Row = ({ k, v }: { k: string; v?: string | null }) => (
  <View style={{ flexDirection: 'row', paddingVertical: 5 }}>
    <Text style={{ width: 120, color: colors.muted }}>{k}</Text><Text style={{ flex: 1, color: colors.ink }}>{v || '—'}</Text>
  </View>
);

const s = StyleSheet.create({
  select: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 14, minHeight: 48 },
  dropdown: { marginTop: 6, backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 10, overflow: 'hidden' },
  search: { borderBottomWidth: 1, borderBottomColor: colors.line, paddingHorizontal: 14, paddingVertical: 10, fontSize: 15, color: colors.ink },
  screen: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  screenPad: { padding: 16, paddingBottom: 40, width: '100%', maxWidth: 960, alignSelf: 'center' },
  btn: { minHeight: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, borderWidth: 1.5, marginBottom: 10 },
  btnText: { fontSize: 16, fontWeight: '600' },
  label: { color: colors.muted, fontSize: 13, marginBottom: 6 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.ink },
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.line },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', marginRight: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  h2: { fontSize: 18, fontWeight: '700', color: colors.ink },
});
export const text = StyleSheet.create({ title: { fontSize: 28, fontWeight: '800', color: colors.ink }, h2: s.h2, sub: { color: colors.muted } });
