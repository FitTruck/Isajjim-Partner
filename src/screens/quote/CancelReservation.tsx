import React, { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { cancelReservation } from '../../api/quoteApi';
import { MAX_REASON } from '../../domain/quote';
import { useAction } from '../../hooks/useAction';
import type { RootStackParamList } from '../../types/navigation';
import { Button } from '../../ui/Button';
import { Notice } from '../../ui/Card';
import { BackHeader, Screen } from '../../ui/Screen';
import { TextCard } from './FormCards';

/** 서버에서 읽을 것이 없는 화면이다. 그사이 상태가 바뀌었으면 서버가 거절하고 까닭을 알려준다. */
export default function CancelReservation({ route, navigation }: NativeStackScreenProps<RootStackParamList, 'CancelReservation'>) {
  const { quoteRequestId } = route.params;
  const { busy, run } = useAction();
  const [reason, setReason] = useState('');

  const submit = () => run(async () => {
    await cancelReservation(quoteRequestId, reason);
    if (navigation.isFocused()) navigation.popTo('QuoteDetail', { quoteRequestId });
  });

  return (
    <Screen
      header={<BackHeader title="예약 취소" />}
      footer={<Button label="예약 취소하기" disabled={reason.trim() === ''} busy={busy} onPress={() => void submit()} />}
    >
      <TextCard title="취소하는 이유" placeholder="예) 트럭이 고장 나서 갈 수 없어요" value={reason} onChange={setReason}
        maxLength={MAX_REASON} disabled={busy} />
      <Notice lines={['이유는 고객에게 그대로 전달돼요', '고객이 낸 돈은 모두 환불되고, 되돌릴 수 없어요']} />
    </Screen>
  );
}
