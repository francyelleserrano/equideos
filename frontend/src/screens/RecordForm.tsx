import React, { useState } from 'react';
import { Alert } from '../alert';
import { useAuth } from '../contexts/AuthContext';
import { Button, DateInput, Input, Screen , SomenteLeitura } from '../components/ui';
import { healthService } from '../services';
import { brToIso, errMsg, isFutureBr, isoToBr, validDate } from '../utils';

type Field = { key: string; label: string; date?: boolean; noFuture?: boolean; required?: boolean; multiline?: boolean; min?: number };

// Nomes dos campos conforme a API (README): atendimento usa dataAtendimento.
const CONFIG: Record<string, { fields: Field[] }> = {
  atendimento: { fields: [
    { key: 'dataAtendimento', label: 'Data do atendimento', date: true, noFuture: true, required: true },
    { key: 'veterinario', label: 'Veterinário', required: true, min: 3 },
    { key: 'motivo', label: 'Motivo', required: true },
    { key: 'diagnostico', label: 'Diagnóstico' },
    { key: 'observacoes', label: 'Observações', multiline: true }] },
  vacinacao: { fields: [
    { key: 'nomeVacina', label: 'Nome da vacina', required: true },
    { key: 'dataAplicacao', label: 'Data de aplicação', date: true, noFuture: true, required: true },
    { key: 'dose', label: 'Dose' },
    { key: 'lote', label: 'Lote' },
    { key: 'proximaDose', label: 'Próxima dose', date: true }] },
};

export default function RecordForm({ route, navigation }: any) {
  const { podeEditar } = useAuth();
  const { kind, equideoId, item } = route.params as { kind: 'atendimento' | 'vacinacao'; equideoId: string; item?: any };
  const cfg = CONFIG[kind];
  const [v, setV] = useState<Record<string, string>>(() =>
    Object.fromEntries(cfg.fields.map((f) => [f.key, f.date ? isoToBr(item?.[f.key]) : (item?.[f.key] ?? '').toString()])));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    for (const f of cfg.fields) {
      const val = v[f.key].trim();
      if (f.required && !val) return Alert.alert('Atenção', `Preencha: ${f.label}.`);
      if (f.min && val && val.length < f.min) return Alert.alert('Atenção', `${f.label}: mínimo de ${f.min} caracteres.`);
      if (f.date && !validDate(val)) return Alert.alert('Atenção', 'Use datas no formato dia/mês/ano, por exemplo 30/09/2024.');
      if (f.noFuture && val && isFutureBr(val)) return Alert.alert('Atenção', `${f.label} não pode ser no futuro.`);
    }
    if (kind === 'vacinacao' && v.proximaDose) {
      const a = brToIso(v.dataAplicacao), p = brToIso(v.proximaDose);
      if (a && p && p <= a) return Alert.alert('Atenção', 'A próxima dose precisa ser depois da data de aplicação.');
    }
    // no PUT o corpo é completo: campos opcionais esvaziados vão como null
    const empty = item ? null : undefined;
    const body = Object.fromEntries(cfg.fields.map((f) => [f.key, f.date ? brToIso(v[f.key]) ?? empty : v[f.key].trim() || (f.required ? undefined : empty)]));
    try {
      setSaving(true);
      if (kind === 'atendimento') item ? await healthService.updAtendimento(equideoId, item.id, body) : await healthService.addAtendimento(equideoId, body);
      else item ? await healthService.updVacinacao(equideoId, item.id, body) : await healthService.addVacinacao(equideoId, body);
      navigation.goBack();
    } catch (e) { Alert.alert('Não foi possível salvar', errMsg(e)); setSaving(false); }
  };

  if (!podeEditar) return <SomenteLeitura />;
  return (
    <Screen>
      {cfg.fields.map((f) => {
        const label = f.label + (f.required ? ' *' : '');
        const set = (t: string) => setV((p) => ({ ...p, [f.key]: t }));
        return f.date
          ? <DateInput key={f.key} label={label} value={v[f.key]} onChangeText={set} />
          : <Input key={f.key} label={label} value={v[f.key]} multiline={f.multiline} onChangeText={set} />;
      })}
      <Button title={item ? 'Salvar alterações' : `Registrar ${kind === 'atendimento' ? 'atendimento' : 'vacinação'}`} onPress={save} loading={saving} />
    </Screen>
  );
}
