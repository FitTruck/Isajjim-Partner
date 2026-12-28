import React, { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { getNotifications, markNotificationRead } from '../api/notificationApi';
import { openDestination } from '../auth/navigationRef';
import { parseTime, timeAgo } from '../domain/format';
import { notificationDestination } from '../domain/notification';
import { usePages } from '../hooks/usePages';
import type { PartnerNotification } from '../types/notification';
import { BackHeader, Empty, LoadError, Loading, Screen, useListContent } from '../ui/Screen';
import { color, text } from '../ui/theme';

async function loadPage(page: number) {
  const { notifications, hasNext } = await getNotifications(page);
  return { items: notifications, last: !hasNext };
}

export default function Notifications() {
  const { items, error, reload, refresh, refreshing, loadMore, loadingMore } =
    usePages(loadPage, ({ notificationId }) => notificationId);
  // 이동할 화면이 없는 알림은 목록을 다시 받지 않으므로 읽은 것을 여기서 표시한다.
  const [opened, setOpened] = useState<number[]>([]);
  const content = useListContent();

  const open = (notification: PartnerNotification) => {
    const { notificationId: id, read } = notification;
    if (!read && !opened.includes(id)) {
      setOpened(ids => [...ids, id]);
      markNotificationRead(id).catch(() => setOpened(ids => ids.filter(other => other !== id)));
    }
    const destination = notificationDestination({ ...notification });
    if (destination) openDestination(destination);
  };

  return (
    <Screen scroll={false} header={<BackHeader title="알림" />}>
      {!items ? (error ? <LoadError error={error} retry={reload} /> : <Loading />) : (
        <FlatList
          data={items} extraData={opened} keyExtractor={({ notificationId }) => String(notificationId)}
          renderItem={({ item }) => (
            <NotificationRow notification={item} unread={!item.read && !opened.includes(item.notificationId)} onPress={() => open(item)} />
          )}
          contentContainerStyle={content} showsVerticalScrollIndicator={false}
          onRefresh={refresh} refreshing={refreshing} onEndReached={loadMore} onEndReachedThreshold={0.5}
          ListEmptyComponent={<Empty title="받은 알림이 없어요" description="견적과 정산 소식을 여기서 볼 수 있어요" />}
          ListFooterComponent={loadingMore ? <ActivityIndicator accessibilityLabel="더 불러오는 중" color={color.brand} /> : null}
        />
      )}
    </Screen>
  );
}

function NotificationRow({ notification, unread, onPress }: { notification: PartnerNotification; unread: boolean; onPress: () => void }) {
  const { title, body, createdDate } = notification;
  const time = timeAgo(parseTime(createdDate));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${unread ? '안 읽은 알림, ' : ''}${title}, ${body}, ${time}`}
      onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.top}>
        {unread && <View style={styles.dot} />}
        <Text style={[text.itemTitle, styles.title]}>{title}</Text>
        <Text style={[text.caption, styles.time]}>{time}</Text>
      </View>
      <Text style={[text.row, styles.body]}>{body}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16, gap: 4, borderRadius: 20, backgroundColor: color.card },
  pressed: { opacity: 0.68 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.brand },
  title: { flex: 1 },
  time: { color: color.hint },
  body: { color: color.body },
});
