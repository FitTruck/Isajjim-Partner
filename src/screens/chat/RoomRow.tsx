import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { parseTime, timeAgo } from '../../domain/format';
import type { ChatRoom } from '../../types/chat';
import { Avatar } from '../../ui/Avatar';
import { CheckBox } from '../../ui/Form';
import { color, text } from '../../ui/theme';

interface Props {
  room: ChatRoom;
  /** 편집 중일 때만 넘긴다. */
  checked?: boolean;
  onPress: () => void;
}

export function RoomRow({ room: { target, lastMessageAt, lastMessageContent, unreadCount }, checked, onPress }: Props) {
  const editing = checked !== undefined;
  return (
    <Pressable accessibilityRole={editing ? 'checkbox' : 'button'} accessibilityState={editing ? { checked } : undefined}
      onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      {editing && <CheckBox checked={checked} />}
      <Avatar uri={target.profileImageUrl} size={62} />
      <View style={styles.details}>
        <View style={styles.line}>
          <Text style={[text.label, styles.fill]} numberOfLines={1}>{target.name}</Text>
          <Text style={[text.row, styles.time]}>{lastMessageAt ? timeAgo(parseTime(lastMessageAt)) : ''}</Text>
        </View>
        <View style={styles.line}>
          <Text style={[text.row, styles.fill, styles.message]} numberOfLines={2}>{lastMessageContent}</Text>
          {!editing && unreadCount > 0 && (
            <View accessibilityLabel={`안 읽은 메시지 ${unreadCount}개`} style={styles.badge}>
              <Text style={[text.rowStrong, styles.count]}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

export function RoomDivider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  pressed: { opacity: 0.68 },
  details: { flex: 1, gap: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  time: { color: color.hint },
  message: { minHeight: 44, color: color.body },
  badge: { minWidth: 28, height: 28, paddingHorizontal: 8, borderRadius: 99, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: 'Pretendard-SemiBold', color: '#FFF' },
  divider: { height: 1, marginLeft: 90, marginRight: 16, backgroundColor: color.line },
});
