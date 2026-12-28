import React from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Image } from 'expo-image';
import { Icon } from '../../ui/Icon';
import { color, text } from '../../ui/theme';
import type { ConversationMessage, MessageGroup } from './conversation';

interface Props {
  group: MessageGroup;
  mine: boolean;
  onPreview: (photos: string[], index: number) => void;
  onRetry: (message: ConversationMessage) => void;
}

export function MessageBubble({ group: { message, photos, time }, mine, onPreview, onRetry }: Props) {
  const failed = message.delivery === 'failed';
  const corner = mine ? styles.sent : styles.received;
  return (
    <View style={[styles.row, mine && styles.mine]}>
      {failed && (
        <Pressable accessibilityRole="button" accessibilityLabel="메시지 다시 보내기" onPress={() => onRetry(message)} style={styles.retry}>
          <Icon name="retry" />
        </Pressable>
      )}
      {photos.length > 0
        ? <Photos photos={photos} narrow={failed} corner={corner} onPreview={onPreview} />
        : (
          <View style={[styles.bubble, corner]}>
            <Text selectable style={[text.body, mine && styles.myText]}>{message.content}</Text>
          </View>
        )}
      {time !== '' && (
        <View style={styles.status}>
          {failed && <Text style={[text.caption, styles.failure]}>전송 실패</Text>}
          <Text style={[text.caption, styles.time]}>{message.delivery === 'sending' ? '보내는 중' : time}</Text>
        </View>
      )}
    </View>
  );
}

interface PhotosProps { photos: string[]; narrow: boolean; corner: object; onPreview: Props['onPreview'] }

function Photos({ photos, narrow, corner, onPreview }: PhotosProps) {
  const { width } = useWindowDimensions();
  const size = Math.max(80, Math.min(240, width - (narrow ? 144 : 92)));
  const cell = photos.length === 1 ? size : (size - 2) / 2;
  return (
    <View style={[styles.photos, corner, { width: size }]}>
      {photos.map((uri, index) => (
        <Pressable key={index} accessibilityRole="imagebutton" accessibilityLabel="사진 크게 보기" onPress={() => onPreview(photos, index)}>
          <Image source={{ uri }} style={{ width: photos.length === 3 && index === 0 ? size : cell, height: cell }}
            contentFit="cover" cachePolicy="memory-disk" enforceEarlyResizing />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  mine: { flexDirection: 'row-reverse' },
  bubble: { flexShrink: 1, maxWidth: 301, padding: 12, borderRadius: 24 },
  sent: { backgroundColor: color.brand, borderBottomRightRadius: 8 },
  received: { backgroundColor: color.page, borderTopLeftRadius: 8 },
  myText: { fontFamily: 'Pretendard-Medium', color: '#FFF' },
  photos: { flexDirection: 'row', flexWrap: 'wrap', overflow: 'hidden', gap: 2, borderRadius: 24 },
  status: { alignItems: 'flex-end', gap: 2 },
  time: { color: color.hint },
  failure: { color: color.red },
  retry: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: color.chipLine, alignItems: 'center', justifyContent: 'center' },
});
