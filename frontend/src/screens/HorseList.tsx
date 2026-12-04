import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { Button, Empty, ErrorBox, Input, Loading, Select, colors } from '../components/ui';
import { HorseCard } from '../components/HorseCard';
import { useLoad } from '../components/useLoad';
import { useAuth } from '../contexts/AuthContext';
import { racaNome } from '../utils';
import { coatService, horseService } from '../services';

export default function HorseList({ navigation }: any) {
  const { podeEditar } = useAuth();
  const [q, setQ] = useState('');
  const [sexo, setSexo] = useState('');
  const [raca, setRaca] = useState('');
  const [pelagem, setPelagem] = useState('');
  const { data, loading, error, reload } = useLoad(async () => {
    const [horses, coats] = await Promise.all([horseService.list(), coatService.list()]);
    return { horses, coats };
  });

  // raças em uso no plantel (id -> nome), em ordem alfabética
  const racas = useMemo(() => {
    const m = new Map<string, string>();
    (data?.horses ?? []).forEach((h) => { const n = racaNome(h); if (h.racaId && n) m.set(h.racaId, n); });
    return [...m.entries()].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [data]);
  const list = useMemo(() => (data?.horses ?? []).filter((h) =>
    h.nome.toLowerCase().includes(q.toLowerCase()) && (!sexo || h.sexo === sexo) && (!raca || h.racaId === raca) && (!pelagem || h.pelagemId === pelagem)), [data, q, sexo, raca, pelagem]);

  if (loading) return <Loading />;
  if (error || !data) return <ErrorBox text={error} onRetry={reload} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={list}
        keyExtractor={(h) => h.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 90, width: '100%', maxWidth: 960, alignSelf: 'center' }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} />}
        ListHeaderComponent={<>
          <Input placeholder="Buscar por nome" value={q} onChangeText={setQ} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 }}>
            <View style={{ flex: 1, minWidth: 150 }}>
              <Select label="Sexo" placeholder="Todos" allowClear value={sexo} onChange={setSexo} options={[{ value: 'F', label: 'Fêmeas' }, { value: 'M', label: 'Machos' }]} />
            </View>
            <View style={{ flex: 1, minWidth: 150 }}>
              <Select label="Raça" placeholder="Todas" clearLabel="Todas" allowClear value={raca} onChange={setRaca} options={racas.map((r) => ({ value: r.id, label: r.nome }))} />
            </View>
            <View style={{ flex: 1, minWidth: 150 }}>
              <Select label="Pelagem" placeholder="Todas" clearLabel="Todas" allowClear value={pelagem} onChange={setPelagem} options={data.coats.map((c) => ({ value: c.id, label: c.nome }))} />
            </View>
          </View>
        </>}
        ListEmptyComponent={<Empty text={data.horses.length ? 'Nenhum animal com esses filtros.' : podeEditar ? 'Nenhum equídeo cadastrado ainda. Toque em "Novo equídeo".' : 'Nenhum equídeo cadastrado ainda.'} />}
        renderItem={({ item }) => <HorseCard horse={item} onPress={() => navigation.navigate('HorseDetails', { id: item.id })} />}
      />
      {podeEditar && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 16, alignItems: 'center', paddingHorizontal: 16 }}>
          <View style={{ width: '100%', maxWidth: 928 }}>
            <Button title="+ Novo equídeo" onPress={() => navigation.navigate('HorseForm')} />
          </View>
        </View>
      )}
    </View>
  );
}
