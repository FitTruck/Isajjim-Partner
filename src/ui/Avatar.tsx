import React from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import { Icon } from './Icon';

interface Props { uri?: string; size: number; square?: boolean }

export function Avatar({ uri, size, square }: Props) {
  const shape = { width: size, height: size, borderRadius: square ? 12 : size / 2 };
  return (
    <View style={[shape, { backgroundColor: '#EEE', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }]}>
      {uri ? <Image source={{ uri }} style={shape} contentFit="cover" /> : <Icon name="avatar-person" />}
    </View>
  );
}
