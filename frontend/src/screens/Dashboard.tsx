import React from 'react';
import { Text, View } from 'react-native';
import { Card, ErrorBox, Loading, Screen, SectionTitle, Badge, colors, text } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { healthService, horseService, reproService } from '../services';
import { fmtDate, racaNome } from '../utils';

const Stat = ({ n, label, tone }: { n: number; label: string; tone?: string }) => (
  <Card style={{ flex: 1, minWidth: '45%', marginBottom: 0 }}>
    <Text style={{ fontSize: 32, fontWeight: '800', color: tone ?? colors.primary }}>{n}</Text>
    <Text style={{ color: colors.muted }}>{label}</Text>
  </Card>
);

export default function Dashboard({ navigation }: any) {
  const { data, loading, error, reload } = useLoad(async () => {
    const [horses, vacc, repro] = await Promise.all([horseService.list(), healthService.pendingVaccines(30), reproService.inProgress()]);
    return { horses, vacc, repro };
  });
  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox text={error} onRetry={reload} />;

  const { horses, vacc, repro } = data;
  const machos = horses.filter((h) => h.sexo === 'M').length;
  const atrasadas = vacc.filter((v) => v.atrasada).length;
  const racas = Object.entries(horses.reduce<Record<string, number>>((a, h) => { const r = racaNome(h) || 'Sem raça'; a[r] = (a[r] ?? 0) + 1; return a; }, {}));
  const partos = [...repro].filter((r) => r.dataPrevistaParto).sort((a, b) => a.dataPrevistaParto!.localeCompare(b.dataPrevistaParto!)).slice(0, 3);

  return (
    <Screen>
      <Text style={text.title}>Plantel</Text>
      <Text style={[text.sub, { marginBottom: 16 }]}>Situação de hoje</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Stat n={horses.length} label="Equídeos" />
        <Stat n={horses.length - machos} label="Fêmeas" />
        <Stat n={machos} label="Machos" />
        <Stat n={repro.length} label="Reproduções em andamento" />
        <Stat n={vacc.length - atrasadas} label="Vacinas a vencer (30 dias)" tone={colors.warn} />
        <Stat n={atrasadas} label="Vacinas atrasadas" tone={colors.danger} />
      </View>

      <SectionTitle>Por raça</SectionTitle>
      <Card>
        {racas.length === 0 && <Text style={text.sub}>Nenhum animal cadastrado.</Text>}
        {racas.map(([r, n]) => (
          <View key={r} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 }}>
            <Text style={{ color: colors.ink }}>{r}</Text><Text style={{ fontWeight: '700' }}>{n}</Text>
          </View>
        ))}
      </Card>

      <SectionTitle>Próximos partos</SectionTitle>
      {partos.length === 0 ? <Card><Text style={text.sub}>Nenhum parto previsto.</Text></Card> : partos.map((r) => (
        <Card key={r.id} onPress={() => (r.equideo?.id ?? r.equideoId) && navigation.navigate('HorseDetails', { id: r.equideo?.id ?? r.equideoId, tab: 'reproducao' })}>
          <Text style={{ fontWeight: '700', fontSize: 16 }}>{r.equideo?.nome ?? 'Égua'}</Text>
          <Text style={text.sub}>Previsão: {fmtDate(r.dataPrevistaParto)}</Text>
        </Card>
      ))}
      <SectionTitle>Vacinas pendentes</SectionTitle>
      {vacc.length === 0 ? <Card><Text style={text.sub}>Nenhuma vacina pendente nos próximos 30 dias.</Text></Card> :
        [...vacc].sort((x, y) => Number(!!y.atrasada) - Number(!!x.atrasada)).slice(0, 5).map((v, i) => {
          const hid = v.equideoId ?? v.equideo?.id;
          return (
            <Card key={String(v.id ?? i)} onPress={() => hid && navigation.navigate('HorseDetails', { id: hid, tab: 'saude' })}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '700' }}>{v.equideoNome ?? v.equideo?.nome ?? 'Equídeo'}</Text>
                <Badge text={v.atrasada ? 'Atrasada' : 'A vencer'} tone={v.atrasada ? 'danger' : 'warn'} />
              </View>
              <Text style={text.sub}>{v.nomeVacina ?? v.vacina} · {fmtDate(v.proximaDose)}</Text>
            </Card>
          );
        })}
    </Screen>
  );
}
