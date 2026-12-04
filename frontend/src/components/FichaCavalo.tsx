import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Image, PanResponder, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Alert } from '../alert';
import { FICHA_IMAGEM, FICHA_PROPORCAO } from '../assets';
import { ENVIAR_ESCALA_API, ENVIAR_ROTACAO_API } from '../config';
import { SIMBOLOS } from '../data/simbolos';
import { useAuth } from '../contexts/AuthContext';
import { caracteristicaService } from '../services';
import { simbolosService } from '../services/simbolos';
import { photoUrl } from '../services/api';
import { Ajuste, ajustesStore } from '../services/ajustes';
import { Equideo, Simbolo } from '../types';
import { age, coatName, errMsg, fmtDate, maeNome, paiNome, racaNome } from '../utils';
import { Button, ErrorBox, Input, colors } from './ui';

const NUDGE = 0.002;                         // 0,2% do desenho por toque nas setas
const CORES = ['#1F5FA8', '#C0392B', '#1C2420', '#7A4B1E', '#2E7D32', '#8E44AD'];
const MAX_IMG_BYTES = 300_000;
const ESC_MIN = 0.5, ESC_MAX = 3, ESC_PASSO = 0.1;
const GIRO_PASSO = 15;                       // graus por toque

// Um símbolo na tela. x/y são frações (0-1) do desenho. `saved` = último estado confirmado no servidor.
interface Item {
  key: string; id?: string;
  nome: string; imagem?: string; alt?: string; descricao?: string;
  x: number; y: number; escala: number; rotacao: number;
  saved?: { x: number; y: number; escala: number; rotacao: number; descricao: string };
}

// Seleção de símbolo com imagem: um brilho que segue o contorno da própria imagem (qualquer formato/tamanho), sem moldura.
const glow: any = Platform.select({
  web: { filter: 'drop-shadow(0px 0px 4px #FFC107)' },
  default: { shadowColor: '#FFC107', shadowOpacity: 1, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
});

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const r4 = (n: number) => +n.toFixed(4);
const eq = (a: number, b: number) => Math.abs(a - b) < 0.0005;
const sem = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const pendente = (i: Item) =>
  !i.id || !i.saved || !eq(i.x, i.saved.x) || !eq(i.y, i.saved.y) || (i.descricao ?? '') !== i.saved.descricao ||
  (ENVIAR_ESCALA_API && !eq(i.escala, i.saved.escala)) || (ENVIAR_ROTACAO_API && i.rotacao !== i.saved.rotacao);

// corpo enviado à API (POST/PUT com o corpo completo)
const paraApi = (i: Item, atualizando: boolean) => {
  const body: any = { nome: i.nome, coordenadaX: r4(i.x), coordenadaY: r4(i.y), imagem: i.imagem, alt: i.alt ?? i.nome };
  const d = i.descricao?.trim();
  if (d) body.descricao = d;
  else if (atualizando && i.saved?.descricao) body.descricao = null; // descrição apagada
  if (ENVIAR_ESCALA_API) body.escala = +i.escala.toFixed(2);
  if (ENVIAR_ROTACAO_API) body.rotacao = Math.round(i.rotacao);
  return body;
};

type Props = {
  equideoId: string;
  horse?: Equideo;                                 // dados resumidos do animal, mostrados acima da imagem
  onDraggingChange?: (dragging: boolean) => void;  // a tela pai desliga a rolagem durante o arrasto
  onDirtyChange?: (dirty: boolean) => void;        // a tela pai avisa antes de descartar alterações sem "OK"
};

export default function FichaCavalo({ equideoId, horse, onDraggingChange, onDirtyChange }: Props) {
  const { width: winW } = useWindowDimensions();
  const { podeEditar } = useAuth(); // perfil "usuario" só consulta
  const isDesktop = winW >= 800;

  const [ratio, setRatio] = useState(FICHA_PROPORCAO);
  const [items, setItems] = useState<Item[]>([]);
  const itemsRef = useRef<Item[]>([]); itemsRef.current = items;
  const ajRef = useRef<Record<string, Ajuste>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [canvas, setCanvas] = useState({ w: 0, h: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [showJson, setShowJson] = useState(false);
  const counter = useRef(0);

  // catálogo (pasta assets/simbolos + criadas no app) e formulário de nova característica
  const [catalogo, setCatalogo] = useState<Simbolo[]>(SIMBOLOS);
  const [novoOpen, setNovoOpen] = useState(false);
  const [nNome, setNNome] = useState('');
  const [nSimbolo, setNSimbolo] = useState('');
  const [nCor, setNCor] = useState(CORES[0]);
  const [nImg, setNImg] = useState<string | null>(null);
  const [criando, setCriando] = useState(false);

  const pendentes = items.filter(pendente);
  useEffect(() => { onDirtyChange?.(pendentes.length > 0); }, [pendentes.length]); // eslint-disable-line
  const handleDrag = useCallback((d: boolean) => onDraggingChange?.(d), [onDraggingChange]);

  const load = useCallback(async () => {
    try {
      setError(''); setLoading(true);
      const [remote, aj, cat] = await Promise.all([caracteristicaService.list(equideoId), ajustesStore.get(equideoId), simbolosService.list()]);
      ajRef.current = aj;
      setCatalogo(cat);
      setItems(remote.map((r) => {
        const escala = r.escala ?? aj[r.id]?.escala ?? 1;
        const rotacao = r.rotacao ?? aj[r.id]?.rotacao ?? 0;
        const x = clamp01(r.coordenadaX), y = clamp01(r.coordenadaY);
        const descricao = r.descricao?.trim() || undefined;
        return { key: `r${r.id}`, id: r.id, nome: r.nome, imagem: r.imagem ?? undefined, alt: r.alt ?? undefined, descricao, x, y, escala, rotacao, saved: { x, y, escala, rotacao, descricao: descricao ?? '' } };
      }));
      setSelected(null);
    } catch (e) { setError(errMsg(e)); }
    finally { setLoading(false); }
  }, [equideoId]);
  useEffect(() => { load(); }, [load]);

  // símbolo do catálogo que corresponde ao que o back devolveu (por caminho da imagem, depois por nome)
  const porImagem = useMemo(() => new Map(catalogo.map((c) => [c.imagem, c])), [catalogo]);
  const porNome = useMemo(() => new Map(catalogo.map((c) => [sem(c.nome), c])), [catalogo]);
  const simboloOf = (i: Item): Simbolo =>
    (i.imagem ? porImagem.get(i.imagem) : undefined) ?? porNome.get(sem(i.nome)) ??
    { id: '?', nome: i.nome, imagem: i.imagem ?? '', simbolo: i.nome.slice(0, 1).toUpperCase(), cor: '#5F6B63' };

  const sel = items.find((i) => i.key === selected);

  // ---------- ações em um símbolo ----------
  const add = (c: Simbolo) => {
    const key = `n${++counter.current}`;
    const off = (items.length % 6) * 0.03; // cada novo símbolo nasce um pouco deslocado, não empilhado
    setItems((p) => [...p, { key, nome: c.nome, imagem: c.imagem, alt: c.alt ?? c.nome, x: 0.5 + off, y: 0.5 + off, escala: 1, rotacao: 0 }]);
    setSelected(key);
  };
  const move = useCallback((key: string, x: number, y: number) => {
    setItems((p) => p.map((i) => (i.key === key ? { ...i, x: clamp01(x), y: clamp01(y) } : i)));
  }, []);
  const nudge = (dx: number, dy: number) => setItems((p) => p.map((i) => (i.key === selected ? { ...i, x: clamp01(i.x + dx), y: clamp01(i.y + dy) } : i)));
  const setDescricao = (t: string) => setItems((p) => p.map((i) => (i.key === selected ? { ...i, descricao: t } : i)));

  // tamanho e giro: se o back ainda não guarda, ficam salvos só neste aparelho/navegador
  const ajustar = (campo: 'escala' | 'rotacao', calc: (atual: number) => number) => {
    const it = itemsRef.current.find((i) => i.key === selected);
    if (!it) return;
    const valor = calc(it[campo]);
    const viaApi = campo === 'escala' ? ENVIAR_ESCALA_API : ENVIAR_ROTACAO_API;
    if (it.id && !viaApi) { ajRef.current = { ...ajRef.current, [it.id]: { ...ajRef.current[it.id], [campo]: valor } }; ajustesStore.set(equideoId, ajRef.current); }
    setItems((p) => p.map((i) => (i.key === it.key ? { ...i, [campo]: valor, saved: i.saved && !viaApi ? { ...i.saved, [campo]: valor } : i.saved } : i)));
  };
  const mudarEscala = (d: number) => ajustar('escala', (a) => Math.round(Math.min(ESC_MAX, Math.max(ESC_MIN, a + d)) * 10) / 10);
  const girar = (d: number) => ajustar('rotacao', (a) => (((a + d) % 360) + 360) % 360);

  // "OK": POST se for novo, PUT se for um símbolo já salvo que foi alterado
  const salvarItem = async (it: Item) => {
    const body = paraApi(it, !!it.id);
    let id = it.id;
    if (id) await caracteristicaService.update(equideoId, id, body);
    else {
      const c = await caracteristicaService.create(equideoId, body);
      id = c?.id != null ? String(c.id) : c?.caracteristicaId != null ? String(c.caracteristicaId) : undefined;
      if (!id) { // a API não devolveu o id: procura o símbolo recém-criado
        const known = new Set(itemsRef.current.map((i) => i.id));
        id = (await caracteristicaService.list(equideoId)).find((f) => !known.has(f.id) && f.nome === it.nome)?.id;
      }
    }
    if (id) { ajRef.current = { ...ajRef.current, [id]: { escala: it.escala, rotacao: it.rotacao } }; ajustesStore.set(equideoId, ajRef.current); }
    setItems((p) => p.map((i) => (i.key === it.key ? { ...i, id, saved: { x: it.x, y: it.y, escala: it.escala, rotacao: it.rotacao, descricao: it.descricao ?? '' } } : i)));
  };
  const confirmar = async (key: string) => {
    const it = itemsRef.current.find((i) => i.key === key);
    if (!it) return;
    try { setBusy(key); await salvarItem(it); } catch (e) { Alert.alert('Não foi possível salvar', errMsg(e)); } finally { setBusy(null); }
  };
  const confirmarTodos = async () => {
    try { setBusy('all'); for (const it of itemsRef.current.filter(pendente)) await salvarItem(it); }
    catch (e) { Alert.alert('Não foi possível salvar', errMsg(e)); }
    finally { setBusy(null); }
  };
  const cancelar = (key: string) => {
    const it = itemsRef.current.find((i) => i.key === key);
    if (!it) return;
    if (!it.id || !it.saved) { setItems((p) => p.filter((i) => i.key !== key)); setSelected(null); return; }
    const sv = it.saved;
    setItems((p) => p.map((i) => (i.key === key ? { ...i, x: sv.x, y: sv.y, escala: sv.escala, rotacao: sv.rotacao, descricao: sv.descricao || undefined } : i)));
  };
  const remover = (key: string) => {
    const it = itemsRef.current.find((i) => i.key === key);
    if (!it) return;
    const sai = () => { setItems((p) => p.filter((i) => i.key !== key)); setSelected((s) => (s === key ? null : s)); };
    if (!it.id) return sai();
    Alert.alert('Remover símbolo', `Remover "${it.nome}" da ficha?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Remover', style: 'destructive', onPress: async () => { try { await caracteristicaService.remove(equideoId, it.id!); sai(); } catch (e) { Alert.alert('Erro', errMsg(e)); } } },
    ]);
  };
  const limparTudo = () => Alert.alert('Limpar ficha', 'Remover todos os símbolos desta ficha?', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Limpar', style: 'destructive', onPress: async () => {
      try { setBusy('all'); for (const i of itemsRef.current) if (i.id) await caracteristicaService.remove(equideoId, i.id); setItems([]); setSelected(null); }
      catch (e) { Alert.alert('Erro', errMsg(e)); await load(); } finally { setBusy(null); }
    } },
  ]);

  // ---------- cadastrar / excluir características do catálogo ----------
  const escolherImagem = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, base64: true, quality: 0.5 });
    if (r.canceled) return;
    const a = r.assets[0];
    if (!a.base64) return Alert.alert('Erro', 'Não foi possível ler a imagem.');
    if (a.base64.length * 0.75 > MAX_IMG_BYTES) return Alert.alert('Imagem grande demais', 'Use um desenho pequeno, de até ~300 KB (de preferência PNG com fundo transparente).');
    setNImg(`data:${a.mimeType ?? 'image/png'};base64,${a.base64}`);
  };
  const criar = async () => {
    if (!nNome.trim()) return Alert.alert('Atenção', 'Informe o nome da característica.');
    if (!nImg && !nSimbolo.trim()) return Alert.alert('Atenção', 'Informe um símbolo (até 3 caracteres) ou escolha uma imagem.');
    try {
      setCriando(true);
      await simbolosService.create({ nome: nNome.trim(), simbolo: nSimbolo.trim().slice(0, 3) || undefined, cor: nCor, dataUri: nImg ?? undefined });
      setCatalogo(await simbolosService.list());
      setNNome(''); setNSimbolo(''); setNImg(null); setNovoOpen(false);
    } catch (e) { Alert.alert('Não foi possível cadastrar', errMsg(e)); }
    finally { setCriando(false); }
  };
  const apagarSimbolo = (c: Simbolo) => Alert.alert('Excluir do catálogo', `Excluir "${c.nome}" do catálogo? Os símbolos já posicionados continuam, mas sem o desenho.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: async () => { await simbolosService.remove(c.id); setCatalogo(await simbolosService.list()); } },
  ]);

  // JSON no formato que a API guarda
  const json = useMemo(() => JSON.stringify(items.map((i) => ({ id: i.id ?? null, ...paraApi(i, false), escala: +i.escala.toFixed(2), rotacao: Math.round(i.rotacao) })), null, 2), [items]);
  const exportar = async () => {
    try {
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = url; a.download = `ficha-${equideoId}.json`; a.click();
        URL.revokeObjectURL(url);
      } else await Share.share({ message: json });
    } catch (e) { Alert.alert('Não foi possível exportar', errMsg(e)); }
  };

  if (loading) return <View style={s.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  if (error) return <ErrorBox text={error} onRetry={load} />;

  const base = Math.max(36, Math.min(canvas.w * 0.09, 56));
  const selSim = sel && simboloOf(sel);
  const visiveis = catalogo.filter((c) => sem(c.nome).includes(sem(busca.trim())));

  const botoes = visiveis.map((c) => (
    <View key={c.id}>
      <Pressable onPress={() => add(c)} style={({ pressed }) => [s.charBtn, pressed && { opacity: 0.6 }]}>
        <Glyph sim={c} size={40} />
        <Text style={s.charName} numberOfLines={2}>{c.nome}</Text>
      </Pressable>
      {c.custom && <Pressable onPress={() => apagarSimbolo(c)} hitSlop={8} style={s.del}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 11 }}>✕</Text></Pressable>}
    </View>
  ));

  return (
    <View style={{ gap: 16 }}>
      {horse && <InfoCard horse={horse} />}

      <View style={[{ gap: 16 }, isDesktop && { flexDirection: 'row', alignItems: 'flex-start' }]}>
        {/* ===== lateral: símbolos e ações (só quem pode editar) ===== */}
        {podeEditar && (
          <View style={[s.side, isDesktop ? { width: 280 } : { width: '100%' }]}>
            <Text style={s.title}>Características</Text>
            <Text style={s.hint}>Toque para colocar na ficha, arraste até o ponto exato e confirme com OK.</Text>
            {catalogo.length > 8 && <Input placeholder="Buscar característica" value={busca} onChangeText={setBusca} />}
            {visiveis.length === 0 ? <Text style={{ color: colors.muted }}>Nenhuma característica com esse nome.</Text> : isDesktop
              ? <ScrollView style={{ maxHeight: 420 }} nestedScrollEnabled><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 8, paddingRight: 8 }}>{botoes}</View></ScrollView>
              : <ScrollView horizontal showsHorizontalScrollIndicator={false} nestedScrollEnabled contentContainerStyle={{ gap: 10, paddingRight: 16, paddingTop: 8 }}>{botoes}</ScrollView>}

            <Pressable onPress={() => setNovoOpen((o) => !o)} style={{ marginTop: 14 }}>
              <Text style={{ color: colors.primary, fontWeight: '700' }}>{novoOpen ? '− Fechar' : '+ Nova característica'}</Text>
            </Pressable>
            {novoOpen && (
              <View style={s.form}>
                <Input label="Nome" value={nNome} onChangeText={setNNome} placeholder="Ex.: Mancha na paleta" />
                <Input label="Símbolo (até 3 caracteres)" value={nSimbolo} onChangeText={(t) => setNSimbolo(t.slice(0, 3))} placeholder="Ex.: M1" maxLength={3} />
                <Text style={s.label}>Cor</Text>
                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                  {CORES.map((c) => <Pressable key={c} onPress={() => setNCor(c)} style={[s.swatch, { backgroundColor: c }, nCor === c && { borderColor: colors.ink, borderWidth: 3 }]} />)}
                </View>
                {nImg && <Image source={{ uri: nImg }} resizeMode="contain" style={{ width: 64, height: 64, marginBottom: 10, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: colors.line }} />}
                <Button title={nImg ? 'Trocar imagem' : 'Usar uma imagem (opcional)'} variant="outline" onPress={escolherImagem} />
                <Button title="Adicionar ao catálogo" onPress={criar} loading={criando} />
                <Text style={{ color: colors.muted, fontSize: 12 }}>Fica salvo só neste navegador/aparelho. Para todos verem o desenho, coloque a imagem na pasta assets/simbolos.</Text>
              </View>
            )}

            <View style={s.actions}>
              <Button title="Limpar ficha" variant="outline" onPress={limparTudo} disabled={!items.length || busy !== null} style={{ flex: 1 }} />
              <Button title={`OK em todos (${pendentes.length})`} onPress={confirmarTodos} loading={busy === 'all'} disabled={!pendentes.length || busy !== null} style={{ flex: 1 }} />
            </View>
            {pendentes.length > 0 && <Text style={{ color: colors.warn, textAlign: 'center' }}>{pendentes.length} símbolo(s) aguardando OK</Text>}
          </View>
        )}

        {/* ===== a ficha ===== */}
        <View style={{ flex: 1, alignItems: 'center', width: '100%' }}>
          <View onLayout={(e) => setCanvas({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={[s.canvas, { aspectRatio: ratio }]}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelected(null)}>
              <Image source={FICHA_IMAGEM} resizeMode="contain" style={[{ width: '100%', height: '100%' }, { userSelect: 'none' } as any]}
                onLoad={(e: any) => { const sc = e?.nativeEvent?.source; if (sc?.width && sc?.height) setRatio(sc.width / sc.height); }} />
            </Pressable>
            {canvas.w > 0 && items.map((i) => (
              <Marker key={i.key} item={i} sim={simboloOf(i)} canvas={canvas} size={base * i.escala} editable={podeEditar}
                selected={i.key === selected} onSelect={setSelected} onMove={move} setDragging={handleDrag} />
            ))}
          </View>

          {/* descrição das características, logo abaixo da imagem */}
          <View style={s.descCard}>
            <Text style={s.descTitle}>Descrição das características</Text>
            {items.length === 0 ? <Text style={s.hintFlat}>Nenhuma característica na ficha ainda.</Text> : items.map((i) => {
              const d = i.descricao?.trim();
              return (
                <Pressable key={i.key} onPress={() => setSelected(i.key)} style={[s.descRow, i.key === selected && { backgroundColor: colors.primarySoft }]}>
                  <View style={{ width: 40, alignItems: 'center' }}><Glyph sim={simboloOf(i)} size={34} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700', color: colors.ink }}>{i.nome}</Text>
                    {d ? <Text style={{ color: colors.ink, marginTop: 2, lineHeight: 20 }}>{d}</Text>
                       : <Text style={{ color: colors.muted, marginTop: 2, fontStyle: 'italic' }}>Sem descrição</Text>}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <View style={s.panel}>
            <Text style={{ color: colors.ink, fontWeight: '700', marginBottom: 8 }}>Na ficha ({items.length})</Text>
            {items.length === 0 ? <Text style={s.hintFlat}>Nenhum símbolo ainda.</Text> : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                {items.map((i) => {
                  const on = i.key === selected;
                  return (
                    <Pressable key={i.key} onPress={() => setSelected(i.key)} style={[s.markChip, on && { borderColor: colors.primary, backgroundColor: colors.primarySoft }]}>
                      <Glyph sim={simboloOf(i)} size={22} />
                      <Text style={{ color: colors.ink }}>{i.nome}</Text>
                      {pendente(i) && <Text style={{ color: colors.warn, fontWeight: '800' }}>•</Text>}
                      {podeEditar && <Pressable onPress={() => remover(i.key)} hitSlop={10}><Text style={{ color: colors.danger, fontWeight: '800' }}>✕</Text></Pressable>}
                    </Pressable>
                  );
                })}
              </View>
            )}

            {sel && !podeEditar && <Text style={{ color: colors.ink, fontWeight: '600' }}>{selSim?.nome ?? sel.nome}</Text>}
            {sel && podeEditar && (
              <View style={{ gap: 10 }}>
                <Text style={{ color: colors.ink, fontWeight: '600' }}>{selSim?.nome ?? sel.nome}{pendente(sel) ? ' · aguardando OK' : ''}</Text>
                {pendente(sel) && (
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Button title="OK" onPress={() => confirmar(sel.key)} loading={busy === sel.key} disabled={busy !== null} style={{ flex: 1, marginBottom: 0 }} />
                    <Button title="Cancelar" variant="outline" onPress={() => cancelar(sel.key)} disabled={busy !== null} style={{ flex: 1, marginBottom: 0 }} />
                  </View>
                )}
                <Input label="Descrição (opcional)" value={sel.descricao ?? ''} onChangeText={setDescricao} multiline placeholder="Ex.: pequena, no centro da testa" />
                <View style={s.linha}>
                  <Text style={s.rotulo}>Tamanho</Text>
                  <Nudge label="−" onPress={() => mudarEscala(-ESC_PASSO)} />
                  <Text style={s.valor}>{Math.round(sel.escala * 100)}%</Text>
                  <Nudge label="+" onPress={() => mudarEscala(ESC_PASSO)} />
                </View>
                <View style={s.linha}>
                  <Text style={s.rotulo}>Girar</Text>
                  <Nudge label="↺" onPress={() => girar(-GIRO_PASSO)} />
                  <Text style={s.valor}>{Math.round(sel.rotacao)}°</Text>
                  <Nudge label="↻" onPress={() => girar(GIRO_PASSO)} />
                  <Pressable onPress={() => girar(-sel.rotacao)} hitSlop={8}><Text style={{ color: colors.primary, fontWeight: '600', marginLeft: 6 }}>Zerar</Text></Pressable>
                </View>
                <View style={s.linha}>
                  <Text style={s.rotulo}>Ajuste fino</Text>
                  <Nudge label="←" onPress={() => nudge(-NUDGE, 0)} /><Nudge label="↑" onPress={() => nudge(0, -NUDGE)} />
                  <Nudge label="↓" onPress={() => nudge(0, NUDGE)} /><Nudge label="→" onPress={() => nudge(NUDGE, 0)} />
                </View>
              </View>
            )}
          </View>

          <View style={{ flexDirection: 'row', gap: 20, marginTop: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Pressable onPress={() => setShowJson((v) => !v)}><Text style={s.link}>{showJson ? 'Ocultar JSON' : 'Ver JSON'}</Text></Pressable>
            <Pressable onPress={exportar}><Text style={s.link}>{Platform.OS === 'web' ? 'Baixar arquivo .json' : 'Compartilhar JSON'}</Text></Pressable>
          </View>
          {showJson && <View style={s.json}><Text selectable style={{ fontFamily: Platform.OS === 'web' ? 'monospace' : undefined, fontSize: 12, color: colors.ink }}>{json}</Text></View>}
        </View>
      </View>
    </View>
  );
}

// Dados mínimos do animal, acima da ficha
function InfoCard({ horse }: { horse: Equideo }) {
  const foto = photoUrl(horse.fotos?.[0]?.url);
  const pel = coatName(horse.pelagem);
  const linha = [horse.sexo === 'F' ? 'Fêmea' : 'Macho', racaNome(horse), pel !== '—' ? pel : null].filter(Boolean).join(' · ');
  return (
    <View style={s.info}>
      {foto
        ? <Image source={{ uri: foto }} style={s.infoFoto} />
        : <View style={[s.infoFoto, { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }]}><Text style={{ fontSize: 28 }}>🐴</Text></View>}
      <View style={{ flex: 1 }}>
        <Text style={s.infoNome}>{horse.nome}</Text>
        <Text style={s.infoTxt}>{linha}</Text>
        <Text style={s.infoTxt}>Nasc. {fmtDate(horse.dataNascimento)} · {age(horse.dataNascimento)}</Text>
        <Text style={s.infoTxt}>Pai: {paiNome(horse) ?? '—'} · Mãe: {maeNome(horse) ?? '—'}</Text>
      </View>
    </View>
  );
}

// Desenho do símbolo: a imagem (qualquer tamanho), ou círculo colorido com o texto (só nos exemplos)
function Glyph({ sim, size, ring }: { sim?: Simbolo; size: number; ring?: boolean }) {
  const src: any = sim?.source ?? (sim?.dataUri ? { uri: sim.dataUri } : undefined);
  if (src) return <Image source={src} resizeMode="contain" style={[{ width: size, height: size }, ring && glow, { userSelect: 'none' } as any]} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: sim?.cor ?? colors.primary, borderWidth: 2, borderColor: ring ? '#FFC107' : '#fff', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={[{ color: '#fff', fontWeight: '900', fontSize: size * 0.36 }, { userSelect: 'none' } as any]}>{sim?.simbolo ?? '?'}</Text>
    </View>
  );
}

const Nudge = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} style={({ pressed }) => [s.nudge, pressed && { opacity: 0.6 }]}><Text style={{ fontSize: 18, color: colors.ink }}>{label}</Text></Pressable>
);

type MarkerProps = {
  item: Item; sim: Simbolo; canvas: { w: number; h: number }; size: number; selected: boolean; editable: boolean;
  onSelect: (key: string) => void; onMove: (key: string, x: number, y: number) => void; setDragging: (d: boolean) => void;
};

const webOnly: any = Platform.select({ web: { cursor: 'grab', userSelect: 'none', touchAction: 'none' }, default: {} });

// Arrasto com PanResponder (já vem no React Native; funciona com mouse no PC e com toque no celular).
const Marker = React.memo(function Marker({ item, sim, canvas, size, selected, editable, onSelect, onMove, setDragging }: MarkerProps) {
  const { w, h } = canvas;
  const pos = useRef(new Animated.ValueXY({ x: item.x * w, y: item.y * h })).current;
  const cur = useRef({ x: item.x * w, y: item.y * h });
  const start = useRef({ x: 0, y: 0 });
  const live = useRef({ w, h, item, editable, onSelect, onMove, setDragging });
  live.current = { w, h, item, editable, onSelect, onMove, setDragging };

  // se a ficha for redimensionada ou o ajuste fino mexer no símbolo, reposiciona
  useEffect(() => { cur.current = { x: item.x * w, y: item.y * h }; pos.setValue(cur.current); }, [item.x, item.y, w, h]);

  const finish = (moved: boolean) => {
    const L = live.current;
    L.setDragging(false);
    if (moved) L.onMove(L.item.key, cur.current.x / L.w, cur.current.y / L.h);
  };

  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => live.current.editable,
    onMoveShouldSetPanResponder: () => live.current.editable,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { start.current = { ...cur.current }; live.current.onSelect(live.current.item.key); live.current.setDragging(true); },
    onPanResponderMove: (_, g) => {
      const L = live.current;
      cur.current = { x: Math.min(L.w, Math.max(0, start.current.x + g.dx)), y: Math.min(L.h, Math.max(0, start.current.y + g.dy)) };
      pos.setValue(cur.current);
    },
    onPanResponderRelease: (_, g) => finish(Math.abs(g.dx) + Math.abs(g.dy) > 2),
    onPanResponderTerminate: () => finish(true),
  })).current;

  const Wrap: any = editable ? View : Pressable; // Pressable só no modo consulta (no modo edição atrapalharia o arrasto)
  return (
    <Animated.View {...(editable ? pan.panHandlers : {})} style={[
      { position: 'absolute', left: 0, top: 0, width: size, height: size, zIndex: selected ? 10 : 1,
        transform: [{ translateX: Animated.subtract(pos.x, size / 2) }, { translateY: Animated.subtract(pos.y, size / 2) }] },
      editable && webOnly]}>
      {/* quem só consulta pode tocar para ver a descrição, mas não arrasta */}
      <Wrap {...(editable ? {} : { onPress: () => onSelect(item.key) })} style={{ width: size, height: size, transform: [{ rotate: `${item.rotacao}deg` }] }}>
        <Glyph sim={sim} size={size} ring={selected} />
      </Wrap>
    </Animated.View>
  );
});

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  info: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: colors.line },
  infoFoto: { width: 72, height: 72, borderRadius: 10 },
  infoNome: { fontSize: 20, fontWeight: '800', color: colors.ink },
  infoTxt: { color: colors.muted, marginTop: 2 },
  side: { backgroundColor: colors.card, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colors.line },
  title: { fontSize: 18, fontWeight: '700', color: colors.ink },
  label: { color: colors.muted, fontSize: 13, marginBottom: 6 },
  form: { marginTop: 12, padding: 12, borderRadius: 10, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line },
  swatch: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: '#fff' },
  del: { position: 'absolute', top: -6, right: -6, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center' },
  hint: { color: colors.muted, marginTop: 4, marginBottom: 12 },
  hintFlat: { color: colors.muted },
  link: { color: colors.primary, fontWeight: '600' },
  charBtn: { minWidth: 90, minHeight: 84, padding: 8, borderRadius: 10, backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  charName: { color: colors.muted, fontSize: 12, marginTop: 4, textAlign: 'center', maxWidth: 90 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  canvas: { width: '100%', maxWidth: 700, backgroundColor: '#fff', borderRadius: 8, borderWidth: 1, borderColor: colors.line },
  descCard: { width: '100%', maxWidth: 700, backgroundColor: colors.card, borderRadius: 12, padding: 12, marginTop: 12, borderWidth: 1, borderColor: colors.line },
  descTitle: { color: colors.ink, fontWeight: '700', fontSize: 16, marginBottom: 6 },
  descRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 8 },
  panel: { width: '100%', maxWidth: 700, backgroundColor: colors.card, borderRadius: 12, padding: 12, marginTop: 12, borderWidth: 1, borderColor: colors.line },
  markChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.bg },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  rotulo: { color: colors.muted, width: 84 },
  valor: { width: 56, textAlign: 'center', fontWeight: '700', color: colors.ink },
  nudge: { width: 44, height: 40, borderRadius: 8, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  json: { width: '100%', maxWidth: 700, backgroundColor: colors.card, borderRadius: 8, padding: 12, borderWidth: 1, borderColor: colors.line, marginTop: 8 },
});
