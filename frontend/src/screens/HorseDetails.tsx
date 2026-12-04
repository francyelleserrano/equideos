import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { Alert } from '../alert';
import FichaCavalo from '../components/FichaCavalo';
import { Badge, Button, Card, Chips, ErrorBox, Input, Loading, Row, SectionTitle, colors } from '../components/ui';
import { useLoad } from '../components/useLoad';
import { useAuth } from '../contexts/AuthContext';
import { healthService, horseService, reproService } from '../services';
import { photoUrl } from '../services/api';
import { Equideo, FichaSanitaria, Reproducao, Vacinacao } from '../types';
import { age, coatName, errMsg, fmtDate, maeNome, paiNome, racaNome } from '../utils';

type Tab = 'detalhes' | 'saude' | 'reproducao' | 'resenha';

const vaccTone = (v: Vacinacao): { t: string; tone: 'ok' | 'warn' | 'danger' } => {
  if (v.atrasada) return { t: 'Atrasada', tone: 'danger' };
  if (!v.proximaDose) return { t: 'Em dia', tone: 'ok' };
  const d = (new Date(v.proximaDose).getTime() - Date.now()) / 86400000;
  return d < 0 ? { t: 'Atrasada', tone: 'danger' } : d <= 30 ? { t: 'Próxima', tone: 'warn' } : { t: 'Em dia', tone: 'ok' };
};

export default function HorseDetails({ route, navigation }: any) {
  const { id } = route.params as { id: string };
  const [tab, setTab] = useState<Tab>(route.params?.tab ?? 'detalhes');
  const [dragging, setDragging] = useState(false);
  const [dirty, setDirty] = useState(false);

  const { data, loading, error, reload } = useLoad(async () => {
    const horse = await horseService.find(id);
    const [ficha, repro] = await Promise.all([healthService.get(id).catch(() => ({} as FichaSanitaria)), reproService.history(id).catch(() => [] as Reproducao[])]);
    return { horse, ficha, repro };
  }, [id]);

  useEffect(() => { if (data?.horse?.nome) navigation.setOptions({ title: data.horse.nome }); }, [data?.horse?.nome]);

  const changeTab = (t: Tab) => {
    if (t === tab) return;
    if (tab === 'resenha' && dirty)
      return Alert.alert('Alterações não salvas', 'Sair da resenha sem salvar? As mudanças serão perdidas.', [
        { text: 'Continuar editando', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: () => { setDirty(false); setTab(t); } },
      ]);
    setTab(t);
  };

  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox text={error} onRetry={reload} />;
  const { horse, ficha, repro } = data;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, paddingBottom: 48, width: '100%', maxWidth: 1100, alignSelf: 'center' }} scrollEnabled={!dragging} keyboardShouldPersistTaps="handled">
      <Chips<Tab> value={tab} onChange={(v) => v && changeTab(v)} options={[
        { value: 'detalhes', label: 'Detalhes' }, { value: 'saude', label: 'Ficha sanitária' },
        { value: 'reproducao', label: 'Reprodução' }, { value: 'resenha', label: 'Resenha' }]} />
      {tab === 'detalhes' && <Detalhes horse={horse} nav={navigation} />}
      {tab === 'saude' && <Sanitaria id={id} ficha={ficha} nav={navigation} reload={reload} />}
      {tab === 'reproducao' && <Reproducoes horse={horse} list={repro} nav={navigation} reload={reload} />}
      {tab === 'resenha' && <FichaCavalo equideoId={id} horse={horse} onDraggingChange={setDragging} onDirtyChange={setDirty} />}
    </ScrollView>
  );
}

function Detalhes({ horse, nav }: { horse: Equideo; nav: any }) {
  const { podeEditar } = useAuth();
  const remove = () => Alert.alert('Excluir equídeo', `Excluir ${horse.nome}? Essa ação não pode ser desfeita.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: async () => { try { await horseService.remove(horse.id); nav.goBack(); } catch (e) { Alert.alert('Erro', errMsg(e)); } } },
  ]);
  return (
    <>
      {horse.fotos?.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          {horse.fotos.map((p, i) => <Image key={p.id} source={{ uri: photoUrl(p.url) }} style={{ width: i === 0 ? 300 : 200, height: 220, borderRadius: 12, marginRight: 10 }} />)}
        </ScrollView>
      ) : <Card style={{ alignItems: 'center', padding: 30 }}><Text style={{ fontSize: 40 }}>🐴</Text><Text style={{ color: colors.muted }}>Sem fotografias</Text></Card>}
      <Card>
        <Text style={{ fontSize: 24, fontWeight: '800', color: colors.ink, marginBottom: 8 }}>{horse.nome}</Text>
        <Row k="Sexo" v={horse.sexo === 'F' ? 'Fêmea' : 'Macho'} />
        <Row k="Raça" v={racaNome(horse)} />
        <Row k="Pelagem" v={coatName(horse.pelagem)} />
        <Row k="Nascimento" v={fmtDate(horse.dataNascimento)} />
        <Row k="Idade" v={age(horse.dataNascimento)} />
        <Row k="Pai" v={paiNome(horse)} />
        <Row k="Mãe" v={maeNome(horse)} />
      </Card>
      {horse.paiId ? <Button title="Ver perfil do pai" variant="outline" onPress={() => nav.push('HorseDetails', { id: horse.paiId })} /> : null}
      {horse.maeId ? <Button title="Ver perfil da mãe" variant="outline" onPress={() => nav.push('HorseDetails', { id: horse.maeId })} /> : null}
      {podeEditar && <Button title="Editar" variant="outline" onPress={() => nav.navigate('HorseForm', { id: horse.id })} />}
      {podeEditar && <Button title="Excluir" variant="danger" onPress={remove} />}
    </>
  );
}

function Sanitaria({ id, ficha, nav, reload }: { id: string; ficha: FichaSanitaria; nav: any; reload: () => void }) {
  const { podeEditar } = useAuth();
  const [obs, setObs] = useState(ficha.observacoesGerais ?? '');
  const [saving, setSaving] = useState(false);
  const saveObs = async () => { try { setSaving(true); await healthService.saveNotes(id, obs); Alert.alert('Salvo', 'Observações atualizadas.'); } catch (e) { Alert.alert('Erro', errMsg(e)); } finally { setSaving(false); } };
  const del = (title: string, fn: () => Promise<any>) => Alert.alert(title, 'Essa ação não pode ser desfeita.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: async () => { try { await fn(); reload(); } catch (e) { Alert.alert('Erro', errMsg(e)); } } },
  ]);
  return (
    <>
      <SectionTitle>Observações gerais</SectionTitle>
      {podeEditar ? (
        <>
          <Input value={obs} onChangeText={setObs} multiline placeholder="Informações importantes sobre a saúde do animal" />
          <Button title="Salvar observações" variant="outline" onPress={saveObs} loading={saving} />
        </>
      ) : <Text style={{ color: obs ? colors.ink : colors.muted, marginBottom: 12 }}>{obs || 'Sem observações.'}</Text>}

      <SectionTitle right={podeEditar ? <Pressable onPress={() => nav.navigate('RecordForm', { kind: 'atendimento', equideoId: id })}><Text style={{ color: colors.primary, fontWeight: '700' }}>+ Registrar</Text></Pressable> : undefined}>Atendimentos</SectionTitle>
      {!ficha.atendimentos?.length && <Text style={{ color: colors.muted, marginBottom: 12 }}>Nenhum atendimento registrado.</Text>}
      {ficha.atendimentos?.map((a) => (
        <Card key={a.id}>
          <Text style={{ fontWeight: '700' }}>{fmtDate(a.dataAtendimento)} · {a.motivo || 'Atendimento'}</Text>
          <Row k="Veterinário" v={a.veterinario} /><Row k="Diagnóstico" v={a.diagnostico} /><Row k="Observações" v={a.observacoes} />
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 6, display: podeEditar ? 'flex' : 'none' }}>
            <Pressable onPress={() => nav.navigate('RecordForm', { kind: 'atendimento', equideoId: id, item: a })}><Text style={{ color: colors.primary, fontWeight: '600' }}>Editar</Text></Pressable>
            <Pressable onPress={() => del('Excluir atendimento', () => healthService.delAtendimento(id, a.id))}><Text style={{ color: colors.danger, fontWeight: '600' }}>Excluir</Text></Pressable>
          </View>
        </Card>
      ))}

      <SectionTitle right={podeEditar ? <Pressable onPress={() => nav.navigate('RecordForm', { kind: 'vacinacao', equideoId: id })}><Text style={{ color: colors.primary, fontWeight: '700' }}>+ Registrar</Text></Pressable> : undefined}>Vacinações</SectionTitle>
      {!ficha.vacinacoes?.length && <Text style={{ color: colors.muted }}>Nenhuma vacinação registrada.</Text>}
      {ficha.vacinacoes?.map((v) => {
        const st = vaccTone(v);
        return (
          <Card key={v.id}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ fontWeight: '700' }}>{v.nomeVacina}</Text><Badge text={st.t} tone={st.tone} /></View>
            <Row k="Aplicada em" v={fmtDate(v.dataAplicacao)} /><Row k="Dose" v={v.dose} /><Row k="Lote" v={v.lote} /><Row k="Próxima dose" v={fmtDate(v.proximaDose)} />
            <View style={{ flexDirection: 'row', gap: 16, marginTop: 6, display: podeEditar ? 'flex' : 'none' }}>
              <Pressable onPress={() => nav.navigate('RecordForm', { kind: 'vacinacao', equideoId: id, item: v })}><Text style={{ color: colors.primary, fontWeight: '600' }}>Editar</Text></Pressable>
              <Pressable onPress={() => del('Excluir vacinação', () => healthService.delVacinacao(id, v.id))}><Text style={{ color: colors.danger, fontWeight: '600' }}>Excluir</Text></Pressable>
            </View>
          </Card>
        );
      })}
    </>
  );
}

function Reproducoes({ horse, list, nav, reload }: { horse: Equideo; list: Reproducao[]; nav: any; reload: () => void }) {
  const { podeEditar } = useAuth();
  if (horse.sexo !== 'F') return <Text style={{ color: colors.muted }}>O acompanhamento reprodutivo é feito na ficha das éguas.</Text>;
  const emAndamento = list.some((r) => r.situacao === 'Em andamento');
  const del = (r: Reproducao) => Alert.alert('Excluir registro', 'Essa ação não pode ser desfeita.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: async () => { try { await reproService.remove(horse.id, r.id); reload(); } catch (e) { Alert.alert('Erro', errMsg(e)); } } },
  ]);
  return (
    <>
      {podeEditar && <Button title="Nova cobertura" onPress={() => emAndamento ? Alert.alert('Reprodução em andamento', 'Cada égua só pode ter uma reprodução em andamento. Registre o parto ou interrompa a atual.') : nav.navigate('ReproForm', { equideoId: horse.id })} />}
      {!list.length && <Text style={{ color: colors.muted }}>Nenhum registro reprodutivo.</Text>}
      {list.map((r) => (
        <Card key={r.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '700' }}>{r.tipoCobertura ?? 'Cobertura'}</Text>
            <Badge text={r.situacao ?? '—'} tone={r.situacao === 'Em andamento' ? 'warn' : r.situacao === 'Interrompida' ? 'danger' : 'ok'} />
          </View>
          <Row k="Reprodutor" v={r.reprodutor?.nome ?? r.nomeReprodutor} /><Row k="Cobertura" v={fmtDate(r.dataCobertura)} /><Row k="Prenhez" v={fmtDate(r.dataConfirmacaoPrenhez)} />
          <Row k="Previsão parto" v={fmtDate(r.dataPrevistaParto)} /><Row k="Parto" v={fmtDate(r.dataParto)} />
          <View style={{ flexDirection: 'row', gap: 16, marginTop: 6, display: podeEditar ? 'flex' : 'none' }}>
            <Pressable onPress={() => nav.navigate('ReproForm', { equideoId: horse.id, item: r })}><Text style={{ color: colors.primary, fontWeight: '600' }}>Atualizar</Text></Pressable>
            <Pressable onPress={() => del(r)}><Text style={{ color: colors.danger, fontWeight: '600' }}>Excluir</Text></Pressable>
          </View>
        </Card>
      ))}
      <Text style={{ color: colors.muted, marginTop: 6 }}>Após o parto, cadastre o potro no plantel e informe os pais.</Text>
    </>
  );
}
