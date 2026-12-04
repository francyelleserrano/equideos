import React, { useState } from 'react';
import { Alert } from '../alert';
import { Button, Input } from './ui';
import { useAuth } from '../contexts/AuthContext';
import { errMsg } from '../utils';

// Usado na tela obrigatória (senha provisória) e em Cadastros → Minha conta.
export default function ChangePasswordForm({ onDone }: { onDone?: () => void }) {
  const { changePassword } = useAuth();
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [conf, setConf] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!atual || !nova) return Alert.alert('Atenção', 'Preencha a senha atual e a nova senha.');
    if (nova.length < 8) return Alert.alert('Atenção', 'A nova senha precisa ter no mínimo 8 caracteres.');
    if (nova === atual) return Alert.alert('Atenção', 'A nova senha precisa ser diferente da atual.');
    if (nova !== conf) return Alert.alert('Atenção', 'A confirmação não confere com a nova senha.');
    try {
      setSaving(true);
      await changePassword(atual, nova);
      setAtual(''); setNova(''); setConf('');
      Alert.alert('Pronto', 'Senha alterada.');
      onDone?.();
    } catch (e: any) {
      Alert.alert('Não foi possível trocar a senha', e?.response?.status === 401 ? 'A senha atual está incorreta.' : errMsg(e));
    } finally { setSaving(false); }
  };

  return (
    <>
      <Input label="Senha atual" value={atual} onChangeText={setAtual} secureTextEntry />
      <Input label="Nova senha (mínimo 8 caracteres)" value={nova} onChangeText={setNova} secureTextEntry />
      <Input label="Confirmar nova senha" value={conf} onChangeText={setConf} secureTextEntry onSubmitEditing={submit} returnKeyType="go" />
      <Button title="Salvar nova senha" onPress={submit} loading={saving} />
    </>
  );
}
