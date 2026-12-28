import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import type { ChatRoom } from '../../types/chat';
import { Avatar } from '../../ui/Avatar';
import { RoundButton } from '../../ui/Button';
import { useAppNavigation } from '../../ui/Screen';
import { text } from '../../ui/theme';
import { glass } from './glass';

export const ROOM_HEADER_HEIGHT = 102;

/** 메시지가 뒤로 지나가도록 내용 위에 겹쳐 놓는다. */
export function RoomHeader({ target, onMenu }: { target?: ChatRoom['target']; onMenu: () => void }) {
  const navigation = useAppNavigation();
  const back = () => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Chats');
  return (
    <View style={styles.header} pointerEvents="box-none">
      <BlurView tint="light" intensity={28} style={styles.blur} pointerEvents="none" />
      <RoundButton label="뒤로 가기" icon="back" onPress={back} />
      {target && (
        <>
          <View style={styles.center} pointerEvents="none">
            <View style={styles.avatar}><Avatar uri={target.profileImageUrl} size={56} /></View>
            <View style={styles.tag}>
              <Text accessibilityRole="header" style={text.rowStrong} numberOfLines={1}>{target.name}</Text>
            </View>
          </View>
          <RoundButton label="더 보기" icon="more" onPress={onMenu} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: ROOM_HEADER_HEIGHT, marginBottom: -ROOM_HEADER_HEIGHT, zIndex: 1, flexDirection: 'row',
    alignItems: 'flex-start', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8,
  },
  blur: { position: 'absolute', top: 0, left: 0, right: 0, height: 62, backgroundColor: 'rgba(255,255,255,0.52)' },
  center: { alignItems: 'center', maxWidth: 160, flex: 1 },
  avatar: { marginBottom: -4, zIndex: 1 },
  tag: { ...glass, paddingVertical: 6, paddingHorizontal: 12, maxWidth: '100%' },
});
