import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert } from '../alert';
import { Button, Input, Loading, colors } from './ui';
import { errMsg } from '../utils';

// Cadastro simples por nome (pelagens, raças): adicionar, renomear e excluir, com acordeão no pai.
const sem = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const animais = (n: number) => `${n} ${n === 1 ? 'animal' : 'animais'}`;

interface Item { id: string; nome: string }

interface Props {
  singular: string;                 // 'pelagem' | 'raça' (aparece nas mensagens)
  novoRotulo: string;               // 'Nova pelagem' | 'Nova raça'
  placeholder: string;
  itens?: Item[];
  loading?: boolean;
  podeEditar: boolean;              // perfil "usuario" só vê a lista
  uso: (id: string) => number;      // quantos animais usam o item
  bloquearEmUso?: boolean;          // true: não deixa excluir enquanto houver animais usando
  onCreate: (nome: string) => Promise<void>;
  onUpdate: (id: string, nome: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  erro?: (e: any) => string;        // traduz erros específicos (ex.: rota que o backend ainda não tem)
}

export default function NomeCrud({ singular, novoRotulo, placeholder, itens, loading, podeEditar, uso, bloquearEmUso, onCreate, onUpdate, onRemove, erro = errMsg }: Props) {
  const [nome, setNome] = useState('');
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editNome, setEditNome] = useState('');

  const duplicado = (n: string, ignorar?: string) => !!itens?.some((c) => c.id !== ignorar && sem(c.nome) === sem(n)); // ignora maiúsculas e acentos

  const add = async () => {
    const n = nome.trim();
    if (n.length < 3) return Alert.alert('Atenção', `O nome da ${singular} precisa ter pelo menos 3 caracteres.`);
    if (duplicado(n)) return Alert.alert('Atenção', `Essa ${singular} já está cadastrada.`);
    try { setSaving(true); await onCreate(n); setNome(''); }
    catch (e) { Alert.alert('Não foi possível cadastrar', erro(e)); }
    finally { setSaving(false); }
  };

  const salvarEdicao = async () => {
    const n = editNome.trim();
    if (!editId) return;
    if (n.length < 3) return Alert.alert('Atenção', `O nome da ${singular} precisa ter pelo menos 3 caracteres.`);
    if (duplicado(n, editId)) return Alert.alert('Atenção', `Já existe outra ${singular} com esse nome.`);
    try { setSaving(true); await onUpdate(editId, n); setEditId(null); }
    catch (e) { Alert.alert('Não foi possível salvar', erro(e)); }
    finally { setSaving(false); }
  };

  const excluir = (id: string, n: string) => {
    const u = uso(id);
    if (bloquearEmUso && u > 0)
      return Alert.alert(`${singular.charAt(0).toUpperCase()}${singular.slice(1)} em uso`, `"${n}" está sendo usada por ${animais(u)}. Troque a ${singular} deles antes de excluir.`);
    const msg = bloquearEmUso || u === 0
      ? `Excluir "${n}"? Essa ação não pode ser desfeita.`
      : `"${n}" é usada por ${animais(u)}. Eles continuam mostrando o nome, mas a ${singular} não poderá ser escolhida em novos cadastros. Excluir?`;
    Alert.alert(`Excluir ${singular}`, msg, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: async () => { try { await onRemove(id); } catch (e) { Alert.alert('Não foi possível excluir', erro(e)); } } },
    ]);
  };

  return (
    <View>
      {podeEditar && (
        <>
          <Input label={novoRotulo} placeholder={placeholder} value={nome} onChangeText={setNome} onSubmitEditing={add} />
          <Button title={`Cadastrar ${singular}`} variant="outline" onPress={add} loading={saving && !editId} />
        </>
      )}

      {loading ? <Loading /> : !itens?.length ? <Text style={{ color: colors.muted, textAlign: 'center', padding: 12 }}>Nenhuma {singular} cadastrada.</Text> : itens.map((c) => (
        <View key={c.id} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line }}>
          {editId === c.id ? (
            <>
              <Input value={editNome} onChangeText={setEditNome} autoFocus onSubmitEditing={salvarEdicao} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button title="Salvar" onPress={salvarEdicao} loading={saving} style={{ flex: 1, marginBottom: 0 }} />
                <Button title="Cancelar" variant="outline" onPress={() => setEditId(null)} style={{ flex: 1, marginBottom: 0 }} />
              </View>
            </>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, color: colors.ink }}>{c.nome}</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>{uso(c.id) === 0 ? 'Sem animais' : animais(uso(c.id))}</Text>
              </View>
              {podeEditar && (
                <>
                  <Pressable onPress={() => { setEditId(c.id); setEditNome(c.nome); }} hitSlop={8}><Text style={{ color: colors.primary, fontWeight: '600', marginRight: 18 }}>Editar</Text></Pressable>
                  <Pressable onPress={() => excluir(c.id, c.nome)} hitSlop={8}><Text style={{ color: colors.danger, fontWeight: '600' }}>Excluir</Text></Pressable>
                </>
              )}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}
