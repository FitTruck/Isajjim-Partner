import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button } from '../../ui/Button';
import { Icon, type IconName } from '../../ui/Icon';
import { Sheet } from '../../ui/Sheet';
import { color, text } from '../../ui/theme';

interface Props {
  blocked: boolean;
  busy: boolean;
  onClose: () => void;
  onSettings: () => void;
  onReport: () => void;
  onBlock: () => void;
  onUnblock: () => void;
  onLeave: () => void;
}

const CONFIRMS = {
  block: {
    title: '이 고객을 차단할까요?', confirm: '차단하기',
    lines: '서로 메시지를 보낼 수 없고\n이 고객의 새 견적 요청도 받지 않아요\n진행 중인 견적과 예약은 그대로예요',
  },
  leave: {
    title: '채팅방에서 나갈까요?', confirm: '나가기',
    lines: '이 기기의 채팅 목록에서만 사라져요\n새 메시지가 오면 다시 보여요',
  },
};

/** iOS는 닫히는 중인 모달 위에 새 모달을 띄우지 못한다. 그래서 ConfirmSheet로 바꿔 띄우지 않고 같은 시트의 내용을 바꾼다. */
export function RoomMenu({ blocked, busy, onClose, onSettings, onReport, onBlock, onUnblock, onLeave }: Props) {
  const [asking, setAsking] = useState<keyof typeof CONFIRMS>();
  if (!asking) {
    return (
      <Sheet onClose={onClose} busy={busy}>
        <View style={styles.menu}>
          <MenuItem icon="bell-menu" label="알림 설정" disabled={busy} onPress={onSettings} />
          <MenuItem icon="flag" label="신고하기" disabled={busy} onPress={onReport} />
          {blocked
            ? <MenuItem icon="prohibited" label="차단 해제하기" disabled={busy} onPress={onUnblock} />
            : <MenuItem icon="prohibited" label="차단하기" disabled={busy} onPress={() => setAsking('block')} />}
          <MenuItem icon="sign-out" label="채팅방 나가기" danger disabled={busy} onPress={() => setAsking('leave')} />
        </View>
      </Sheet>
    );
  }
  const { title, lines, confirm } = CONFIRMS[asking];
  return (
    <Sheet onClose={onClose} busy={busy}>
      <View style={styles.confirm}>
        <View style={styles.texts}>
          <Text accessibilityRole="header" style={[text.sheetTitle, styles.center]}>{title}</Text>
          <Text style={[text.body, styles.center, styles.muted]}>{lines}</Text>
        </View>
        <View style={styles.actions}>
          <Button label={confirm} busy={busy} onPress={asking === 'block' ? onBlock : onLeave} />
          <Button kind="text" label="취소" disabled={busy} onPress={onClose} />
        </View>
      </View>
    </Sheet>
  );
}

interface MenuItemProps { icon: IconName; label: string; danger?: boolean; disabled: boolean; onPress: () => void }

function MenuItem({ icon, label, danger, disabled, onPress }: MenuItemProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
      <Icon name={icon} />
      <Text style={[text.label, danger && { color: color.red }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  menu: { padding: 16 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 8, paddingVertical: 14 },
  pressed: { opacity: 0.68 },
  confirm: { padding: 16, paddingTop: 32, gap: 20 },
  texts: { gap: 8 },
  center: { textAlign: 'center' },
  muted: { color: color.body },
  actions: { gap: 8 },
});
