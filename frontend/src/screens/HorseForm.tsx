import React, { useEffect, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from '../alert';
import { useAuth } from '../contexts/AuthContext';
import { Button, DateInput, Input, Loading, Screen, Select, SectionTitle, colors , SomenteLeitura } from '../components/ui';
import { coatService, horseService, racaService } from '../services';
import { photoUrl } from '../services/api';
import { Equideo, Foto, Pelagem, Raca } from '../types';
import { brToIso, errMsg, isFutureBr, isoToBr, racaNome, validDate } from '../utils';

const MAX = 10;

function Parent({ label, sexo, horses, id, nome, onChange }: { label: string; sexo: 'M' | 'F'; horses: Equideo[]; id: string; nome: string; onChange: (id: string, nome: string) => void }) {
  const opts = horses.filter((h) => h.sexo === sexo).map((h) => ({ value: h.id, label: h.nome }));
  return (
    <View>
      <Select label={`${label} (cadastrado)`} placeholder="Nenhum" allowClear clearLabel="Nenhum (informar nome)" value={id} onChange={(v) => onChange(v, '')} options={opts} />
      {!id && <Input label={`${label} (informar nome)`} value={nome} onChangeText={(t) => onChange('', t)} placeholder="Se não estiver cadastrado" />}
    </View>
  );
}

export default function HorseForm({ route, navigation }: any) {
  const { podeEditar } = useAuth();
  const editId: string | undefined = route.params?.id;
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [coats, setCoats] = useState<Pelagem[]>([]);
  const [horses, setHorses] = useState<Equideo[]>([]);
  const [racas, setRacas] = useState<Raca[]>([]);
  const [f, setF] = useState({ nome: '', sexo: '' as 'M' | 'F' | '', racaId: '', pelagemId: '', dataNascimento: '', paiId: '', paiNome: '', maeId: '', maeNome: '' });
  const [existing, setExisting] = useState<Foto[]>([]);
  const [novas, setNovas] = useState<string[]>([]);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  useEffect(() => {
    (async () => {
      try {
        const [c, h, rac] = await Promise.all([coatService.list(), horseService.list(), racaService.list()]);
        let lista = rac;
        setCoats(c); setHorses(h.filter((x) => x.id !== editId));
        if (editId) {
          const e = await horseService.find(editId);
          setF({ nome: e.nome, sexo: e.sexo, racaId: e.racaId ?? '', pelagemId: e.pelagemId ?? '', dataNascimento: isoToBr(e.dataNascimento),
            paiId: e.paiId ?? '', paiNome: e.paiId ? '' : e.nomePai ?? '', maeId: e.maeId ?? '', maeNome: e.maeId ? '' : e.nomeMae ?? '' });
          setExisting(e.fotos ?? []);
          // raça já excluída da lista: continua como opção, para não perder o valor atual
          if (e.racaId && !lista.some((r) => r.id === e.racaId)) lista = [...lista, { id: e.racaId, nome: `${racaNome(e) ?? 'Raça removida'} (removida)` }];
        }
        setRacas(lista);
      } catch (e) { Alert.alert('Erro', errMsg(e)); navigation.goBack(); }
      finally { setReady(true); }
    })();
  }, []);

  const pick = async () => {
    const room = MAX - existing.length - novas.length;
    if (room <= 0) return Alert.alert('Limite', `Máximo de ${MAX} fotos.`);
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsMultipleSelection: true, selectionLimit: room, quality: 0.7 });
    if (!r.canceled) setNovas((p) => [...p, ...r.assets.map((a) => a.uri)].slice(0, MAX - existing.length));
  };

  const removeExisting = (fotoId: string) => Alert.alert('Remover foto', 'Excluir esta foto?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: async () => { try { await horseService.removePhoto(editId!, fotoId); setExisting((p) => p.filter((x) => x.id !== fotoId)); } catch (e) { Alert.alert('Erro', errMsg(e)); } } },
  ]);

  const save = async () => {
    const nome = f.nome.trim();
    if (nome.length < 3) return Alert.alert('Atenção', 'O nome precisa ter pelo menos 3 caracteres.');
    if (!f.sexo) return Alert.alert('Atenção', 'Selecione o sexo.');
    if (!f.dataNascimento || !validDate(f.dataNascimento)) return Alert.alert('Atenção', 'Informe a data de nascimento no formato dia/mês/ano, por exemplo 30/09/2021.');
    if (isFutureBr(f.dataNascimento)) return Alert.alert('Atenção', 'A data de nascimento não pode ser no futuro.');
    if (!f.racaId) return Alert.alert('Atenção', racas.length ? 'Escolha a raça.' : 'Cadastre uma raça em Cadastros antes de cadastrar o equídeo.');
    if (!f.pelagemId) return Alert.alert('Atenção', coats.length ? 'Escolha a pelagem.' : 'Cadastre uma pelagem em Cadastros antes de cadastrar o equídeo.');

    const empty = editId ? null : undefined; // na edição, esvaziar a filiação envia null
    const body: any = {
      nome, sexo: f.sexo, racaId: f.racaId, pelagemId: f.pelagemId, dataNascimento: brToIso(f.dataNascimento),
      paiId: f.paiId || empty, nomePai: f.paiId ? undefined : f.paiNome.trim() || empty,
      maeId: f.maeId || empty, nomeMae: f.maeId ? undefined : f.maeNome.trim() || empty,
    };
    let id = editId;
    try {
      setSaving(true);
      const saved = editId ? await horseService.update({ id: editId, ...body }) : await horseService.create(body);
      id = saved?.id ?? editId;
    } catch (e) { setSaving(false); return Alert.alert('Não foi possível salvar', errMsg(e)); }

    // as fotos só podem ser enviadas depois que o resumo existe
    if (novas.length && id) {
      try { await horseService.uploadPhotos(id, novas); }
      catch (e) { setSaving(false); Alert.alert('Cadastro salvo, mas as fotos não foram enviadas', errMsg(e)); navigation.goBack(); return; }
    }
    setSaving(false);
    navigation.goBack();
  };

  if (!podeEditar) return <SomenteLeitura />;
  if (!ready) return <Loading />;
  return (
    <Screen>
      <SectionTitle>Informações básicas</SectionTitle>
      <Input label="Nome *" value={f.nome} onChangeText={set('nome')} />
      <Select label="Sexo *" value={f.sexo} onChange={(v) => setF((p) => ({ ...p, sexo: v as any }))} options={[{ value: 'F', label: 'Fêmea' }, { value: 'M', label: 'Macho' }]} />
      <DateInput label="Data de nascimento *" value={f.dataNascimento} onChangeText={set('dataNascimento')} />
      <Select label="Raça *" value={f.racaId} onChange={set('racaId')} options={racas.map((r) => ({ value: r.id, label: r.nome }))} />
      {racas.length === 0 && <Text style={{ color: colors.warn, marginTop: -6, marginBottom: 12 }}>Nenhuma raça cadastrada. Cadastre em Cadastros.</Text>}
      <Select label="Pelagem *" value={f.pelagemId} onChange={set('pelagemId')} options={coats.map((c) => ({ value: c.id, label: c.nome }))} />
      {coats.length === 0 && <Text style={{ color: colors.warn, marginTop: -6, marginBottom: 12 }}>Nenhuma pelagem cadastrada. Cadastre em Cadastros.</Text>}

      <SectionTitle>Genealogia</SectionTitle>
      <Parent label="Pai" sexo="M" horses={horses} id={f.paiId} nome={f.paiNome} onChange={(id, n) => setF((p) => ({ ...p, paiId: id, paiNome: n }))} />
      <Parent label="Mãe" sexo="F" horses={horses} id={f.maeId} nome={f.maeNome} onChange={(id, n) => setF((p) => ({ ...p, maeId: id, maeNome: n }))} />

      <SectionTitle>Fotografias ({existing.length + novas.length}/{MAX})</SectionTitle>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {existing.map((p) => (
          <Pressable key={p.id} onPress={() => removeExisting(p.id)}>
            <Image source={{ uri: photoUrl(p.url) }} style={{ width: 90, height: 90, borderRadius: 8 }} />
            <Text style={{ position: 'absolute', top: 2, right: 6, color: '#fff', fontWeight: '800' }}>✕</Text>
          </Pressable>
        ))}
        {novas.map((u) => (
          <Pressable key={u} onPress={() => setNovas((p) => p.filter((x) => x !== u))}>
            <Image source={{ uri: u }} style={{ width: 90, height: 90, borderRadius: 8, borderWidth: 2, borderColor: colors.primary }} />
            <Text style={{ position: 'absolute', top: 2, right: 6, color: '#fff', fontWeight: '800' }}>✕</Text>
          </Pressable>
        ))}
      </View>
      <Button title="Adicionar fotos" variant="outline" onPress={pick} />
      <Button title={editId ? 'Salvar alterações' : 'Cadastrar equídeo'} onPress={save} loading={saving} style={{ marginTop: 10 }} />
    </Screen>
  );
}
