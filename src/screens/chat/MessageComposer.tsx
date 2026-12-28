import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { color, text } from '../../ui/theme';
import { showAlert } from '../../utils/alert';
import { glass } from './glass';

const MAX_LENGTH = 2000;

function useBottomSpace() {
  const { bottom } = useSafeAreaInsets();
  const [keyboard, setKeyboard] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => { shown.remove(); hidden.remove(); };
  }, []);
  return 12 + (keyboard ? 0 : bottom);
}

interface Props { sendingPhotos: boolean; onSend: (content: string) => void; onPickPhotos: () => void }

export function MessageComposer({ sendingPhotos, onSend, onPickPhotos }: Props) {
  const [draft, setDraft] = useState('');
  const input = useRef<TextInput>(null);
  const paddingBottom = useBottomSpace();
  const content = draft.trim();
  const send = () => { onSend(content); setDraft(''); };
  const explainVoice = () => showAlert('음성으로 입력하기', '키보드의 마이크 버튼을 누르면 말로 입력할 수 있어요',
    () => input.current?.focus());
  return (
    <View style={[styles.bar, { paddingBottom }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="사진 보내기" accessibilityState={{ disabled: sendingPhotos, busy: sendingPhotos }}
        disabled={sendingPhotos} onPress={onPickPhotos} style={styles.add}>
        {sendingPhotos ? <ActivityIndicator color={color.brand} /> : <Icon name="plus" color={color.black} />}
      </Pressable>
      <View style={styles.field}>
        <TextInput
          ref={input} style={[text.body, styles.input]} value={draft} onChangeText={setDraft} maxLength={MAX_LENGTH}
          accessibilityLabel="메시지 입력" placeholder="메시지 입력" placeholderTextColor={color.hint} selectionColor={color.brand}
          multiline numberOfLines={Platform.OS === 'web' ? 1 : undefined}
        />
        {content ? (
          <Pressable accessibilityRole="button" accessibilityLabel="메시지 보내기" hitSlop={5} onPress={send} style={styles.send}>
            <View style={styles.up}><Icon name="back" color="#FFF" /></View>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel="음성 입력 안내" onPress={explainVoice} style={styles.mic}>
            <Icon name="mic" />
          </Pressable>
        )}
      </View>
    </View>
  );
}

export function BlockedBar({ busy, onUnblock }: { busy: boolean; onUnblock: () => void }) {
  const paddingBottom = useBottomSpace();
  return (
    <View style={[styles.blocked, { paddingBottom }]}>
      <Text style={[text.row, styles.blockedText]}>차단한 고객이에요. 서로 메시지를 보낼 수 없어요</Text>
      <Button kind="gray" label="차단 해제하기" busy={busy} onPress={onUnblock} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { padding: 12, flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  add: { ...glass, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  field: { ...glass, flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'flex-end' },
  input: { flex: 1, minHeight: 44, maxHeight: 120, paddingLeft: 16, paddingRight: 8, paddingVertical: 10, outlineWidth: 0 },
  mic: { padding: 10 },
  send: { margin: 5, width: 34, height: 34, borderRadius: 17, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' },
  up: { transform: [{ rotate: '90deg' }] },
  blocked: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },
  blockedText: { color: color.body, textAlign: 'center' },
});
