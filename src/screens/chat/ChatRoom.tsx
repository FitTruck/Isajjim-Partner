import React, { useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Keyboard, Platform } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getRoom, setBlocked } from '../../api/chatApi';
import { errorCode, errorMessage } from '../../api/errors';
import { uploadPhoto } from '../../api/photoUpload';
import { getMyUserId } from '../../auth/tokenStorage';
import { useAction } from '../../hooks/useAction';
import type { ChatMessage } from '../../types/chat';
import type { RootStackParamList } from '../../types/navigation';
import ImageViewer from '../../ui/ImageViewer';
import { Empty, LoadError, Loading, Screen } from '../../ui/Screen';
import { showAlert } from '../../utils/alert';
import { MAX_PHOTOS } from './conversation';
import { hideRooms } from './hiddenRooms';
import { BlockedBar, MessageComposer } from './MessageComposer';
import { MessageList } from './MessageList';
import { getOutbox, removeOutgoing, sendMessage, settleOutbox, subscribeOutbox } from './outbox';
import { RoomHeader } from './RoomHeader';
import { RoomMenu } from './RoomMenu';
import { useChatRoom } from './useChatRoom';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatRoom'>;

/** 채팅방을 보다가 다른 방의 알림을 누르면 같은 화면에 params만 바뀐다. */
export default function ChatRoom(props: Props) {
  const { params } = props.route;
  return <Conversation key={'roomId' in params ? `room:${params.roomId}` : `customer:${params.customerId}`} {...props} />;
}

function Conversation({ route, navigation }: Props) {
  const chat = useChatRoom(route.params);
  const { room, messages } = chat;
  const roomId = room?.roomId;
  const myUserId = getMyUserId();
  const [menu, setMenu] = useState(false);
  const [preview, setPreview] = useState<{ photos: string[]; index: number }>();
  const photos = useAction();
  const { busy, run } = useAction();

  const outbox = useSyncExternalStore(subscribeOutbox, () => getOutbox(roomId), () => getOutbox(roomId));
  useLayoutEffect(() => { if (roomId) settleOutbox(roomId, messages); }, [roomId, messages]);
  const shown = useMemo(() => [...messages, ...outbox], [messages, outbox]);

  const send = (content: string, type: ChatMessage['type']) => {
    if (roomId) sendMessage(roomId, content, type, messages.at(-1)?.messageId ?? 0);
  };
  const retry = ({ messageId, content, type }: ChatMessage) => {
    if (!roomId) return;
    if (room.blockedByMe) return showAlert('차단한 고객이에요', '차단을 해제하고 다시 보내 주세요');
    removeOutgoing(roomId, messageId);
    send(content, type);
  };
  const sendPhotos = () => photos.run(async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], quality: Platform.OS === 'android' ? 1 : 0.8, allowsMultipleSelection: true, orderedSelection: true, selectionLimit: MAX_PHOTOS,
    });
    if (picked.canceled) return;
    const urls = await Promise.all(picked.assets.slice(0, MAX_PHOTOS).map(asset => uploadPhoto('CHAT', asset)));
    // 올리는 동안 로그아웃하면 다른 사람 이름으로 보내질 수 있다.
    if (getMyUserId() === myUserId) urls.forEach(url => send(url, 'IMAGE'));
  }, error => { showAlert('사진을 보내지 못했어요', errorMessage(error)); return true; });

  const changeBlocked = (blocked: boolean) => run(async () => {
    if (!roomId) return;
    await setBlocked(roomId, blocked);
    chat.setBlockedByMe(blocked);
    setMenu(false);
  });
  const leave = () => run(async () => {
    if (!roomId) return;
    // 방을 연 뒤에 온 메시지까지 포함해 숨기려면 마지막 메시지 시각을 새로 받아야 한다.
    await hideRooms([await getRoom(roomId)]);
    setMenu(false);
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Chats');
  });
  const loadMore = () => {
    chat.loadMore().catch(error => showAlert('이전 메시지를 불러오지 못했어요', errorMessage(error)));
  };
  const openFromMenu = (open: () => void) => () => { setMenu(false); open(); };

  return (
    <Screen white scroll={false} header={<RoomHeader target={room?.target} onMenu={() => { Keyboard.dismiss(); setMenu(true); }} />}>
      {!room ? <RoomState error={chat.error} retry={chat.retry} /> : (
        <>
          <MessageList messages={shown} myUserId={myUserId} quote={room.quote} loadingMore={chat.loadingMore}
            onLoadMore={loadMore} onPreview={(uris, index) => setPreview({ photos: uris, index })} onRetry={retry} />
          {room.blockedByMe
            ? <BlockedBar busy={busy} onUnblock={() => changeBlocked(false)} />
            : <MessageComposer sendingPhotos={photos.busy} onSend={content => send(content, 'TEXT')} onPickPhotos={sendPhotos} />}
          {menu && (
            <RoomMenu blocked={!!room.blockedByMe} busy={busy} onClose={() => setMenu(false)}
              onSettings={openFromMenu(() => navigation.navigate('NotificationSettings'))}
              onReport={openFromMenu(() => navigation.navigate('ChatReport', { roomId: room.roomId }))}
              onBlock={() => changeBlocked(true)} onUnblock={() => changeBlocked(false)} onLeave={leave} />
          )}
        </>
      )}
      {preview && (
        <ImageViewer visible onClose={() => setPreview(undefined)} count={preview.photos.length} initialIndex={preview.index}
          renderImage={(index, width, height) => (
            <Image source={{ uri: preview.photos[index] }} style={{ width, height: height * 0.85 }} contentFit="contain" cachePolicy="memory-disk" />
          )} />
      )}
    </Screen>
  );
}

function RoomState({ error, retry }: { error: unknown; retry: () => void }) {
  if (!error) return <Loading />;
  // 견적을 보내기 전에는 다시 시도해도 열리지 않는다.
  if (errorCode(error) === 'CHAT-003') return <Empty title="아직 채팅할 수 없어요" description={errorMessage(error)} />;
  return <LoadError error={error} retry={retry} />;
}
