import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { getRooms } from '../../api/chatApi';
import { chatSocket } from '../../api/chatSocket';
import { getMyUserId } from '../../auth/tokenStorage';
import { useAction } from '../../hooks/useAction';
import { useLoad } from '../../hooks/useLoad';
import type { ChatRoom, ChatRoomUpdate } from '../../types/chat';
import { Icon } from '../../ui/Icon';
import { Empty, LoadError, Loading, Screen, TabHeader, useAppNavigation, useListContent } from '../../ui/Screen';
import { ConfirmSheet } from '../../ui/Sheet';
import { color, TAB_BAR_SPACE, text } from '../../ui/theme';
import { glass } from './glass';
import { hideRooms, readHiddenRooms, searchRooms, visibleRooms } from './hiddenRooms';
import { RoomDivider, RoomRow } from './RoomRow';

function useRooms() {
  const list = useLoad(getRooms);
  const hidden = useLoad(readHiddenRooms);
  const { reload } = list;
  // 갱신 소식에는 고객 이름이 없고 새로 생긴 방일 수도 있어, 받을 때마다 목록을 다시 불러온다.
  useFocusEffect(useCallback(() => {
    const userId = getMyUserId();
    if (!userId) return;
    let justLoaded = chatSocket.connected;
    return chatSocket.subscribe(`/sub/user/${userId}`,
      (update: ChatRoomUpdate) => { if (update.myRole === 'PARTNER') void reload(); },
      () => {
        // 연결을 기다리거나 끊긴 동안 온 메시지를 놓치지 않는다.
        if (!justLoaded) void reload();
        justLoaded = false;
      });
  }, [reload]));
  const rooms = list.data && hidden.data && visibleRooms(list.data, hidden.data);
  return { ...list, rooms, reloadHidden: hidden.reload };
}

export default function Chats() {
  const navigation = useAppNavigation();
  const { rooms, error, reload, refresh, refreshing, reloadHidden } = useRooms();
  const { busy, run } = useAction();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<number[]>();
  const [confirming, setConfirming] = useState(false);
  const content = useListContent(true);
  const editing = selected !== undefined;
  const chosen = rooms?.filter(({ roomId }) => selected?.includes(roomId)) ?? [];

  const edit = () => {
    if (chosen.length) setConfirming(true);
    else setSelected(editing ? undefined : []);
  };
  const press = ({ roomId }: ChatRoom) => {
    if (!selected) return navigation.navigate('ChatRoom', { roomId });
    setSelected(selected.includes(roomId) ? selected.filter(id => id !== roomId) : [...selected, roomId]);
  };
  const leave = () => run(async () => {
    await hideRooms(chosen);
    await reloadHidden();
    setConfirming(false);
    setSelected(undefined);
    setSearch('');
  });

  const action = chosen.length ? '나가기' : editing ? '완료' : '편집';
  const right = rooms?.length ? (
    <Pressable accessibilityRole="button" onPress={edit} style={({ pressed }) => [styles.edit, pressed && styles.pressed]}>
      <Text style={[text.label, chosen.length > 0 && { color: color.red }]}>{action}</Text>
    </Pressable>
  ) : <View />;

  return (
    <Screen tab white scroll={false} header={<TabHeader title="채팅" right={right} />}>
      {!rooms ? (error ? <LoadError error={error} retry={reload} /> : <Loading />) : !rooms.length ? <NoRooms /> : (
        <>
          <SearchField value={search} onChange={setSearch} />
          <FlatList
            data={searchRooms(rooms, search)} extraData={selected} keyExtractor={({ roomId }) => String(roomId)}
            renderItem={({ item }) => <RoomRow room={item} checked={selected?.includes(item.roomId)} onPress={() => press(item)} />}
            ItemSeparatorComponent={RoomDivider} ListEmptyComponent={<Empty title="검색 결과가 없어요" />}
            contentContainerStyle={[content, styles.list]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
            onRefresh={refresh} refreshing={refreshing}
          />
        </>
      )}
      {confirming && (
        <ConfirmSheet title={`채팅방 ${chosen.length}개에서 나갈까요?`} confirm="나가기" cancel="취소" busy={busy}
          lines={['이 기기의 채팅 목록에서만 사라져요', '새 메시지가 오면 다시 보여요']}
          onClose={() => setConfirming(false)} onConfirm={leave} />
      )}
    </Screen>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <View style={styles.search}>
      <Icon name="search" />
      <TextInput
        accessibilityLabel="채팅 검색" value={value} onChangeText={onChange} clearButtonMode="while-editing" returnKeyType="search"
        placeholder="고객 이름 또는 대화 내용 검색" placeholderTextColor={color.hint} selectionColor={color.brand}
        style={[text.body, styles.input]}
      />
    </View>
  );
}

function NoRooms() {
  return (
    <View style={styles.empty}>
      <Image source={require('../../../assets/brand/empty-chat.svg')} style={styles.emptyImage} />
      <Text style={text.cardTitle}>아직 대화가 없어요</Text>
      <Text style={[text.body, styles.muted]}>고객과 나눈 대화가 여기에 보여요</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  edit: { ...glass, borderRadius: 99, height: 48, paddingHorizontal: 16, justifyContent: 'center' },
  pressed: { opacity: 0.68 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, marginHorizontal: 16, marginVertical: 8,
    paddingHorizontal: 12, borderRadius: 12, backgroundColor: color.gray,
  },
  input: { flex: 1, padding: 0, outlineWidth: 0 },
  list: { paddingHorizontal: 0, paddingTop: 0, gap: 0 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, paddingBottom: TAB_BAR_SPACE },
  emptyImage: { width: 48, height: 48, marginBottom: 12 },
  muted: { color: color.body },
});
