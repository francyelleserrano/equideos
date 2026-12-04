import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert } from '../alert';
import { Badge, Button, Input, Loading, Select, colors } from './ui';
import { useLoad } from './useLoad';
import { userService } from '../services';
import { Perfil } from '../types';
import { errMsg } from '../utils';

const PERFIS = [
  { value: 'usuario', label: 'Usuário (só consulta)' },
  { value: 'admin', label: 'Administrador (cadastra, altera e remove dados)' },
];
const rotulo = (p: Perfil) => (p === 'super_admin' ? 'Super admin' : p === 'admin' ? 'Administrador' : 'Usuário');

// Cadastro e gestão de pessoas. Só aparece (e só funciona) para o super admin.
export default function UsersPanel() {
  const { data, loading, reload } = useLoad(userService.list);
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [perfil, setPerfil] = useState('usuario');
  const [saving, setSaving] = useState(false);
  const [edit, setEdit] = useState<{ id: string; modo: 'perfil' | 'senha' } | null>(null);
  const [valor, setValor] = useState('');
  const [busy, setBusy] = useState(false);

  const criar = async () => {
    if (!nome.trim() || !email.trim() || !senha) return Alert.alert('Atenção', 'Informe nome, e-mail e a senha provisória.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return Alert.alert('Atenção', 'Informe um e-mail válido.');
    try {
      setSaving(true);
      await userService.create({ nome: nome.trim(), email: email.trim(), senha, perfil: perfil as 'admin' | 'usuario' });
      setNome(''); setEmail(''); setSenha(''); setPerfil('usuario');
      Alert.alert('Usuário cadastrado', 'A senha informada é provisória: a pessoa vai trocá-la no primeiro acesso.');
      await reload();
    } catch (e) { Alert.alert('Não foi possível cadastrar', errMsg(e)); }
    finally { setSaving(false); }
  };

  const abrir = (id: string, modo: 'perfil' | 'senha', atual = '') => { setEdit({ id, modo }); setValor(atual); };

  const salvar = async () => {
    if (!edit) return;
    try {
      setBusy(true);
      if (edit.modo === 'perfil') {
        await userService.setPerfil(edit.id, valor as 'admin' | 'usuario');
        Alert.alert('Perfil alterado', 'Vale quando o token atual da pessoa vencer.');
      } else {
        if (!valor) return Alert.alert('Atenção', 'Informe a nova senha provisória.');
        await userService.setSenha(edit.id, valor);
        Alert.alert('Senha redefinida', 'É provisória: a pessoa precisará trocá-la no próximo acesso.');
      }
      setEdit(null); await reload();
    } catch (e) { Alert.alert('Não foi possível salvar', errMsg(e)); }
    finally { setBusy(false); }
  };

  const remover = (id: string, n: string) => Alert.alert('Remover conta', `Remover a conta de "${n}"? Vale quando o token atual da pessoa vencer.`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Remover', style: 'destructive', onPress: async () => { try { await userService.remove(id); await reload(); } catch (e) { Alert.alert('Não foi possível remover', errMsg(e)); } } },
  ]);

  return (
    <View>
      <Text style={{ color: colors.ink, fontWeight: '700', marginBottom: 8 }}>Cadastrar pessoa</Text>
      <Input label="Nome" value={nome} onChangeText={setNome} />
      <Input label="E-mail (usado no login)" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
      <Input label="Senha provisória" value={senha} onChangeText={setSenha} secureTextEntry />
      <Select label="Perfil" value={perfil} onChange={setPerfil} options={PERFIS} />
      <Button title="Cadastrar" variant="outline" onPress={criar} loading={saving} />

      <Text style={{ color: colors.ink, fontWeight: '700', marginTop: 8, marginBottom: 4 }}>Contas cadastradas</Text>
      {loading ? <Loading /> : !data?.length ? <Text style={{ color: colors.muted }}>Nenhuma conta.</Text> : data.map((u) => (
        <View key={u.id} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, color: colors.ink, fontWeight: '600' }}>{u.nome}</Text>
              <Text style={{ color: colors.muted }}>{u.email}</Text>
            </View>
            <Badge text={rotulo(u.perfil)} tone={u.perfil === 'usuario' ? 'neutral' : 'ok'} />
          </View>
          {u.perfil !== 'super_admin' && (
            <View style={{ flexDirection: 'row', gap: 18, marginTop: 8 }}>
              <Pressable onPress={() => abrir(u.id, 'perfil', u.perfil)}><Text style={{ color: colors.primary, fontWeight: '600' }}>Perfil</Text></Pressable>
              <Pressable onPress={() => abrir(u.id, 'senha')}><Text style={{ color: colors.primary, fontWeight: '600' }}>Redefinir senha</Text></Pressable>
              <Pressable onPress={() => remover(u.id, u.nome)}><Text style={{ color: colors.danger, fontWeight: '600' }}>Remover</Text></Pressable>
            </View>
          )}
          {edit?.id === u.id && (
            <View style={{ marginTop: 10 }}>
              {edit.modo === 'perfil'
                ? <Select label="Novo perfil" value={valor} onChange={setValor} options={PERFIS} />
                : <Input label="Nova senha provisória" value={valor} onChangeText={setValor} secureTextEntry />}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button title="Salvar" onPress={salvar} loading={busy} style={{ flex: 1, marginBottom: 0 }} />
                <Button title="Cancelar" variant="outline" onPress={() => setEdit(null)} style={{ flex: 1, marginBottom: 0 }} />
              </View>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}
