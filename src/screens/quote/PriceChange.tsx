import React, { useState } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getQuoteDetail, proposePrice } from '../../api/quoteApi';
import { won } from '../../domain/format';
import { MAX_REASON, priceError } from '../../domain/quote';
import { useAction } from '../../hooks/useAction';
import { useLoad } from '../../hooks/useLoad';
import type { RootStackParamList } from '../../types/navigation';
import type { QuoteRequest } from '../../types/quote';
import { Button } from '../../ui/Button';
import { Notice } from '../../ui/Card';
import { BackHeader, LoadError, Loading, Screen, useAppNavigation } from '../../ui/Screen';
import { PriceCard, TextCard } from './FormCards';

export default function PriceChange({ route }: NativeStackScreenProps<RootStackParamList, 'PriceChange'>) {
  const { quoteRequestId } = route.params;
  const { data, error, reload } = useLoad(() => getQuoteDetail(quoteRequestId), quoteRequestId);
  if (data) return <PriceChangeForm key={quoteRequestId} request={data.request} reload={reload} />;
  return (
    <Screen header={<BackHeader title="금액 변경 요청" />}>
      {error ? <LoadError error={error} retry={() => void reload()} /> : <Loading />}
    </Screen>
  );
}

function PriceChangeForm({ request, reload }: { request: QuoteRequest; reload: () => Promise<void> }) {
  const { quoteRequestId } = request;
  const navigation = useAppNavigation();
  const { busy, run } = useAction();
  const [price, setPrice] = useState(request.proposedPrice ?? null);
  const [reason, setReason] = useState(request.proposedReason ?? '');

  const disabled = request.status !== 'SELECTED';
  const same = price !== null && price === request.price;
  const ready = !disabled && !same && priceError(price) === null && reason.trim() !== '';

  const submit = () => run(async () => {
    if (price == null) return;
    await proposePrice(quoteRequestId, price, reason);
    if (navigation.isFocused()) navigation.popTo('QuoteDetail', { quoteRequestId });
  }, () => { void reload(); });

  return (
    <Screen
      header={<BackHeader title="금액 변경 요청" />}
      footer={<Button label="고객에게 요청하기" disabled={!ready} busy={busy} onPress={() => void submit()} />}
    >
      {disabled && <Notice lines={['예약된 이사만 금액을 바꿀 수 있어요']} />}
      <PriceCard
        title="바꿀 총금액" hint={request.price == null ? '' : `지금 금액은 ${won(request.price)}이에요`}
        error={same ? '지금 금액과 다르게 입력해 주세요' : null} price={price} onChange={setPrice} disabled={disabled || busy}
      />
      <TextCard title="바뀐 이유" placeholder="예) 에어컨 이전 설치가 추가됐어요" value={reason} onChange={setReason}
        maxLength={MAX_REASON} disabled={disabled || busy} />
      <Notice lines={['고객이 동의해야 금액이 바뀌어요', '오르면 차액을 더 결제하고, 내리면 차액을 돌려줘요']} />
    </Screen>
  );
}
