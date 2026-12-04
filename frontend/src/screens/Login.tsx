import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import { Alert } from '../alert';
import { Button, Input, colors } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { errMsg } from '../utils';

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email.trim() || !senha) return Alert.alert('Atenção', 'Informe o e-mail e a senha.');
    try { setLoading(true); await signIn(email, senha); }
    catch (e: any) { Alert.alert('Não foi possível entrar', e?.response?.status === 401 ? 'E-mail ou senha incorretos.' : errMsg(e)); setLoading(false); }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
      <View style={{ width: '100%', maxWidth: 420 }}>
        <Text style={{ fontSize: 40, marginBottom: 4 }}>🐴</Text>
        <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800' }}>Projeto Equídeos</Text>
        <Text style={{ color: '#C7D9CE', marginBottom: 28 }}>Entre para acessar as fichas do plantel.</Text>
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 18 }}>
          <Input label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" />
          <Input label="Senha" value={senha} onChangeText={setSenha} secureTextEntry onSubmitEditing={submit} returnKeyType="go" />
          <Button title="Entrar" onPress={submit} loading={loading} />
          <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 4 }}>Sem acesso? Peça ao super administrador para cadastrar o seu e-mail.</Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
