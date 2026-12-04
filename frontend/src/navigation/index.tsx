import React from 'react';
import { Text } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../contexts/AuthContext';
import { colors, Loading } from '../components/ui';
import Login from '../screens/Login';
import Dashboard from '../screens/Dashboard';
import HorseList from '../screens/HorseList';
import HorseForm from '../screens/HorseForm';
import HorseDetails from '../screens/HorseDetails';
import RecordForm from '../screens/RecordForm';
import ReproForm from '../screens/ReproForm';
import Cadastros from '../screens/Cadastros';
import TrocarSenha from '../screens/TrocarSenha';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const header = { headerStyle: { backgroundColor: colors.primary }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '700' as const } };
const icon = (e: string) => ({ focused }: { focused: boolean }) => <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{e}</Text>;

// Só 3 abas globais (Resumo, Cavalos, Cadastros). Saúde, reprodução, detalhes e resenha ficam dentro de cada cavalo.
function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ ...header, tabBarActiveTintColor: colors.primary }}>
      <Tab.Screen name="Dashboard" component={Dashboard} options={{ title: 'Resumo', tabBarIcon: icon('🏠') }} />
      <Tab.Screen name="Plantel" component={HorseList} options={{ title: 'Cavalos', tabBarIcon: icon('🐴') }} />
      <Tab.Screen name="Cadastros" component={Cadastros} options={{ title: 'Cadastros', tabBarIcon: icon('📋') }} />
    </Tab.Navigator>
  );
}

export default function Routes() {
  const { token, loading, trocarSenha } = useAuth();
  if (loading) return <Loading />;
  if (!token)
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login" component={Login} />
      </Stack.Navigator>
    );
  if (trocarSenha)
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="TrocarSenha" component={TrocarSenha} />
      </Stack.Navigator>
    );
  return (
    <Stack.Navigator screenOptions={header}>
      <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen name="HorseDetails" component={HorseDetails} options={{ title: 'Cavalo' }} />
      <Stack.Screen name="HorseForm" component={HorseForm} options={{ title: 'Cadastro do equídeo' }} />
      <Stack.Screen name="RecordForm" component={RecordForm} options={{ title: 'Registro' }} />
      <Stack.Screen name="ReproForm" component={ReproForm} options={{ title: 'Reprodução' }} />
    </Stack.Navigator>
  );
}

// URLs do navegador → telas (sem isso, /register cai no Login).
export const linking: any = {
  prefixes: [],
  config: {
    screens: {
      Login: 'login',
      Tabs: { path: '', screens: { Dashboard: 'resumo', Plantel: 'cavalos', Cadastros: 'cadastros' } },
      HorseDetails: 'cavalo/:id',
      HorseForm: 'cavalo-form/:id?',
    },
  },
};
