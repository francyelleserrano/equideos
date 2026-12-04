import React from 'react';
import { KeyboardAvoidingView, Platform, Text, View } from 'react-native';
import ChangePasswordForm from '../components/ChangePasswordForm';
import { Button, colors } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';

// Tela obrigatória: enquanto a senha for provisória, o token só serve para trocá-la.
export default function TrocarSenha() {
  const { signOut } = useAuth();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
      <View style={{ width: '100%', maxWidth: 420 }}>
        <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>Defina sua senha</Text>
        <Text style={{ color: '#C7D9CE', marginBottom: 24, marginTop: 4 }}>A senha que você usou é provisória. Escolha uma nova para continuar.</Text>
        <View style={{ backgroundColor: '#fff', borderRadius: 16, padding: 18 }}>
          <ChangePasswordForm />
          <Button title="Sair" variant="ghost" onPress={signOut} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
