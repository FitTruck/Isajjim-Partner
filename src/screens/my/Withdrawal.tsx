import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { errorCode, errorMessage } from '../../api/errors';
import { withdraw } from '../../api/userApi';
import { resetToLogin } from '../../auth/navigationRef';
import { useAuth } from '../../context/AuthContext';
import { useAction } from '../../hooks/useAction';
import { Button } from '../../ui/Button';
import { Card, Notice } from '../../ui/Card';
import { BackHeader, Screen } from '../../ui/Screen';
import { ConfirmSheet } from '../../ui/Sheet';
import { color, text } from '../../ui/theme';
import { showAlert } from '../../utils/alert';

const EFFECTS = [
  '업체 정보와 정산 계좌가 지워지고 되돌릴 수 없어요',
  '보낸 견적은 모두 마감돼요',
  '같은 계정으로 쓰는 이사찜 고객 앱에서도 함께 탈퇴돼요',
];
/** 예약된 이사나 받을 정산이 남아 탈퇴할 수 없을 때. */
const BLOCKED = ['QUOTE-012', 'QUOTE-016', 'SETTLEMENT-004'];

export default function Withdrawal() {
  const { logout } = useAuth();
  const { busy, run } = useAction();
  const [open, setOpen] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null);
  const close = () => setOpen(false);
  const ask = () => { setBlocked(null); setOpen(true); };

  const leave = () => run(async () => {
    await withdraw();
    logout();
    resetToLogin();
    showAlert('탈퇴했어요', '그동안 이용해 주셔서 감사해요');
  }, error => {
    if (!BLOCKED.includes(errorCode(error) ?? '')) return false;
    setBlocked(errorMessage(error));
    return true;
  });

  // iOS는 시트를 닫으면서 다른 시트를 열지 못하므로 하나의 시트에서 내용만 바꾼다.
  const sheet = blocked
    ? { title: '지금은 탈퇴할 수 없어요', lines: [blocked] }
    : { title: '정말 탈퇴할까요?', lines: ['지워진 정보는 되돌릴 수 없어요'], confirm: '탈퇴하기', cancel: '닫기', onConfirm: leave };
  return (
    <Screen header={<BackHeader title="회원 탈퇴" />} footer={<Button kind="gray" danger label="탈퇴하기" onPress={ask} />}>
      <Card title="탈퇴하면">
        {EFFECTS.map(effect => <Text key={effect} style={[text.row, styles.effect]}>{effect}</Text>)}
      </Card>
      <Notice lines={['예약된 이사나 받을 정산이 남아 있으면', '탈퇴할 수 없어요']} />
      {open && <ConfirmSheet {...sheet} busy={busy} onClose={close} />}
    </Screen>
  );
}

const styles = StyleSheet.create({ effect: { color: color.body } });
