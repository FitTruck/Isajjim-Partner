import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, FlatList, Keyboard, Platform, StyleSheet, View, type ScrollView } from 'react-native';
import { MESSAGE_PAGE_SIZE } from '../../api/chatApi';
import type { ChatQuote } from '../../types/chat';
import { color } from '../../ui/theme';
import { groupMessages, type ConversationMessage, type MessageGroup } from './conversation';
import { MessageBubble } from './MessageBubble';
import { ROOM_HEADER_HEIGHT } from './RoomHeader';
import { LineText, RoomIntro } from './RoomIntro';

// 이만큼 안에 있으면 맨 아래를 보고 있는 것으로 본다.
const LATEST_THRESHOLD = 24;

interface Props {
  messages: ConversationMessage[];
  myUserId: number | null;
  quote?: ChatQuote;
  loadingMore: boolean;
  onLoadMore: () => void;
  onPreview: (photos: string[], index: number) => void;
  onRetry: (message: ConversationMessage) => void;
}

export function MessageList({ messages, myUserId, quote, loadingMore, onLoadMore, onPreview, onRetry }: Props) {
  const groups = useMemo(() => groupMessages(messages), [messages]);
  const list = useRef<FlatList<MessageGroup>>(null);
  const scroll = useStickToLatest(list, messages, loadingMore);
  return (
    <FlatList
      ref={list} style={styles.fill} data={groups} keyExtractor={({ message }) => String(message.messageId)}
      renderItem={({ item, index }) => (
        <View style={styles.item}>
          {index > 0 && item.day && <LineText>{item.day}</LineText>}
          <MessageBubble group={item} mine={item.message.senderId === myUserId} onPreview={onPreview} onRetry={onRetry} />
        </View>
      )}
      ListHeaderComponent={(
        <View style={styles.item}>
          <RoomIntro day={groups[0]?.day} quote={quote} />
          {loadingMore && <ActivityIndicator accessibilityLabel="이전 메시지를 불러오는 중" color={color.brand} />}
        </View>
      )}
      contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
      onStartReachedThreshold={0.1} onStartReached={() => { if (!scroll.atLatest()) onLoadMore(); }}
      maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
      initialNumToRender={Platform.OS === 'web' ? groups.length : MESSAGE_PAGE_SIZE}
      scrollEventThrottle={Platform.OS === 'web' ? 1 : undefined}
      onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
        scroll.moved(contentSize.height - layoutMeasurement.height - contentOffset.y);
      }}
      onContentSizeChange={scroll.resized}
    />
  );
}

/** 맨 아래를 보고 있거나 내가 보냈을 때만 새 메시지를 따라 내려간다. */
function useStickToLatest(list: React.RefObject<FlatList<MessageGroup> | null>, messages: ConversationMessage[], loadingMore: boolean) {
  const opening = useRef(true);
  const fromEnd = useRef(0);
  const latest = messages.at(-1);
  const sending = latest?.delivery === 'sending' ? latest.messageId : undefined;
  const atLatest = () => opening.current || fromEnd.current < LATEST_THRESHOLD;

  useLayoutEffect(() => {
    if (sending !== undefined) fromEnd.current = 0;
  }, [sending]);

  // 웹은 maintainVisibleContentPosition을 지원하지 않아 위에 메시지가 붙으면 보던 자리를 직접 지킨다.
  useLayoutEffect(() => {
    if (Platform.OS !== 'web' || atLatest()) return;
    const node: HTMLElement | undefined = list.current?.getScrollableNode();
    if (node) node.scrollTop = node.scrollHeight - node.clientHeight - fromEnd.current;
  }, [list, messages[0]?.messageId, loadingMore]);

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => list.current?.scrollToEnd({ animated: true }));
    return () => shown.remove();
  }, [list]);

  return {
    atLatest,
    moved: (distance: number) => { fromEnd.current = distance; },
    resized: () => {
      if (!atLatest()) return;
      opening.current = false;
      (list.current?.getNativeScrollRef() as ScrollView | null)?.scrollToEnd({ animated: false });
    },
  };
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: ROOM_HEADER_HEIGHT + 16, paddingBottom: 16, gap: 20 },
  item: { gap: 20 },
});
