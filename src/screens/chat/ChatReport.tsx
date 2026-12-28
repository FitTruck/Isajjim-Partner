import React, { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { reportRoom } from '../../api/chatApi';
import { errorCode, errorMessage } from '../../api/errors';
import { useAction } from '../../hooks/useAction';
import type { ReportReason } from '../../types/chat';
import type { RootStackParamList } from '../../types/navigation';
import { Button } from '../../ui/Button';
import { Card, Notice } from '../../ui/Card';
import { Chips, Input } from '../../ui/Form';
import { BackHeader, Screen } from '../../ui/Screen';
import { showAlert } from '../../utils/alert';

const MAX_DETAIL = 1000;
const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'ABUSE', label: '욕설이나 비방' },
  { value: 'FRAUD', label: '사기나 거짓 정보' },
  { value: 'OFF_APP_DEAL', label: '앱 밖 거래 유도' },
  { value: 'SPAM', label: '광고나 도배' },
  { value: 'SEXUAL', label: '음란하거나 불쾌한 내용' },
  { value: 'OTHER', label: '그 밖의 이유' },
];

export default function ChatReport({ route, navigation }: NativeStackScreenProps<RootStackParamList, 'ChatReport'>) {
  const [reason, setReason] = useState<ReportReason>();
  const [detail, setDetail] = useState('');
  const { busy, run } = useAction();

  const report = () => run(async () => {
    if (!reason) return;
    await reportRoom(route.params.roomId, reason, detail);
    showAlert('신고했어요', '관리자가 대화를 확인할게요', navigation.goBack);
  }, error => {
    if (errorCode(error) !== 'CHAT-005') return false;
    showAlert('이미 신고했어요', errorMessage(error), navigation.goBack);
    return true;
  });

  return (
    <Screen header={<BackHeader title="신고하기" />} footer={<Button label="신고하기" disabled={!reason} busy={busy} onPress={report} />}>
      <Card title="신고하는 이유">
        <Chips kind="single" options={REASONS} selected={reason ? [reason] : []} onPress={setReason} />
      </Card>
      <Card title="자세한 설명">
        <Input label="자세한 설명" value={detail} onChangeText={setDetail} multiline maxLength={MAX_DETAIL}
          placeholder="어떤 일이 있었는지 적어 주세요" />
      </Card>
      <Notice lines={['신고하면 관리자가 이 대화를 확인해요', '상대방에게는 알리지 않아요']} />
    </Screen>
  );
}
