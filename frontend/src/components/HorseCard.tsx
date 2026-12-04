import React from 'react';
import { Image, Text, View } from 'react-native';
import { Card, Badge, colors } from './ui';
import { Equideo } from '../types';
import { age, coatName, racaNome } from '../utils';
import { photoUrl } from '../services/api';

export function HorseCard({ horse, onPress }: { horse: Equideo; onPress: () => void }) {
  const uri = photoUrl(horse.fotos?.[0]?.url);
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', padding: 10 }}>
      {uri ? <Image source={{ uri }} style={{ width: 84, height: 84, borderRadius: 10 }} />
        : <View style={{ width: 84, height: 84, borderRadius: 10, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 30 }}>🐴</Text></View>}
      <View style={{ flex: 1, marginLeft: 12, justifyContent: 'center' }}>
        <Text style={{ fontSize: 17, fontWeight: '700', color: colors.ink }}>{horse.nome}</Text>
        <Text style={{ color: colors.muted, marginVertical: 2 }}>{racaNome(horse) || 'Raça não informada'} · {coatName(horse.pelagem)}</Text>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Badge text={horse.sexo === 'F' ? 'Fêmea' : 'Macho'} tone="neutral" />
          <Text style={{ color: colors.muted }}>{age(horse.dataNascimento)}</Text>
        </View>
      </View>
    </Card>
  );
}
