import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { getMessages, getRoom, markRead, openRoom } from '../../api/chatApi';
import { chatSocket } from '../../api/chatSocket';
import type { ChatMessage, ChatRoom } from '../../types/chat';
import type { RootStackParamList } from '../../types/navigation';
import { addMessage, addOlderPage, EMPTY_HISTORY, syncLatestPage } from './messageHistory';

/** 읽음 처리는 실패해도 다음 메시지를 받거나 방을 다시 열 때 또 보낸다. */
function read(roomId: number) {
  if (AppState.currentState === 'active') markRead(roomId).catch(() => {});
}

/** 화면이 보이는 동안만 방에 연결한다. */
export function useChatRoom(params: RootStackParamList['ChatRoom']) {
  const [room, setRoom] = useState<ChatRoom>();
  const [history, setHistory] = useState(EMPTY_HISTORY);
  const [error, setError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const focused = useIsFocused();
  const target = useRef(params);

  useEffect(() => {
    if (!focused) return;
    let active = true;
    let stop: (() => void) | undefined;
    const fail = (reason: unknown) => { if (active) setError(reason); };

    const listen = (roomId: number, opened?: ChatRoom) => {
      let details: ChatRoom | Promise<ChatRoom> | undefined = opened ?? getRoom(roomId);
      let latest = 0;
      let ready = false;

      const sync = async () => {
        const request = ++latest;
        ready = false;
        try {
          const [current, page] = await Promise.all([details, getMessages(roomId)]);
          if (!active || request !== latest) return;
          setHistory(previous => syncLatestPage(previous, page));
          if (current) setRoom(current);
          details = undefined;
          ready = true;
          read(roomId);
        } catch (error) {
          if (request === latest) fail(error);
        }
      };
      const receive = (message: ChatMessage) => {
        if (!active) return;
        setHistory(previous => addMessage(previous, message));
        if (ready) read(roomId);
      };
      const unsubscribe = chatSocket.subscribe(`/sub/chat/rooms/${roomId}`, receive, sync);
      const appState = AppState.addEventListener('change', state => {
        if (state !== 'active') return;
        details = getRoom(roomId);
        void sync();
      });
      stop = () => { unsubscribe(); appState.remove(); };
      if (!chatSocket.connected) void sync();
    };

    const open = async () => {
      if ('roomId' in target.current) return listen(target.current.roomId);
      const opened = await openRoom(target.current.customerId);
      if (!active) return;
      target.current = { roomId: opened.roomId };
      listen(opened.roomId, opened);
    };

    setError(undefined);
    open().catch(fail);
    return () => { active = false; stop?.(); };
  }, [focused, attempt]);

  const loadMore = async () => {
    if (!room || loadingMore || history.nextPage == null) return;
    setLoadingMore(true);
    try {
      const page = await getMessages(room.roomId, history.nextPage);
      setHistory(previous => addOlderPage(previous, page));
    } finally {
      setLoadingMore(false);
    }
  };

  return {
    room,
    messages: history.messages,
    error, loadingMore, loadMore,
    hasMore: history.nextPage != null,
    retry: () => setAttempt(count => count + 1),
    setBlockedByMe: (blockedByMe: boolean) => setRoom(current => current && { ...current, blockedByMe }),
  };
}
