import React, { useState } from 'react';
import { CommonActions } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { errorCode } from '../../api/errors';
import { getQuoteDetail, sendQuote } from '../../api/quoteApi';
import { shortArea, won } from '../../domain/format';
import { MAX_MESSAGE, priceError } from '../../domain/quote';
import { useAction } from '../../hooks/useAction';
import { useLoad } from '../../hooks/useLoad';
import type { RootStackParamList } from '../../types/navigation';
import type { QuoteDetail } from '../../types/quote';
import { Button } from '../../ui/Button';
import { Notice } from '../../ui/Card';
import { BackHeader, LoadError, Loading, Screen, useAppNavigation } from '../../ui/Screen';
import { ConfirmSheet } from '../../ui/Sheet';
import { closedReason } from './detailView';
import { PriceCard, TextCard } from './FormCards';
import { sentRoutes } from './sentRoutes';

const ACCOUNT_REQUIRED = 'SETTLEMENT-003';

export default function QuoteWrite({ route }: NativeStackScreenProps<RootStackParamList, 'QuoteWrite'>) {
  const { quoteRequestId } = route.params;
  const { data, error, reload } = useLoad(() => getQuoteDetail(quoteRequestId), quoteRequestId);
  if (data) return <QuoteForm key={quoteRequestId} detail={data} reload={reload} />;
  return (
    <Screen header={<BackHeader title="견적 작성" />}>
      {error ? <LoadError error={error} retry={() => void reload()} /> : <Loading />}
    </Screen>
  );
}

/** 계좌를 등록하고 돌아와 요청을 새로 받아도 입력한 내용은 그대로 둔다. */
function QuoteForm({ detail, reload }: { detail: QuoteDetail; reload: () => Promise<void> }) {
  const { request } = detail;
  const { quoteRequestId, startArea, endArea } = request;
  const navigation = useAppNavigation();
  const { busy, run } = useAction();
  const [price, setPrice] = useState(request.price ?? null);
  const [message, setMessage] = useState(request.message ?? '');
  const [sheet, setSheet] = useState<'confirm' | 'account' | null>(null);

  const editing = request.status === 'SENT';
  const title = editing ? '견적 고치기' : '견적 작성';
  const submit = editing ? '견적 고치기' : '견적 보내기';
  const disabled = !request.canSendQuote;
  const unchanged = editing && price === request.price && message.trim() === (request.message ?? '');

  const send = () => run(async () => {
    if (price == null) return;
    await sendQuote(quoteRequestId, price, message);
    setSheet(null);
    if (!navigation.isFocused()) return;
    if (editing) navigation.popTo('QuoteDetail', { quoteRequestId });
    else {
      navigation.dispatch(state => {
        // 새로 넣은 화면의 key는 라우터가 붙인다.
        const routes = sentRoutes(state.routes, quoteRequestId);
        return CommonActions.reset({ ...state, routes, index: routes.length - 1 } as typeof state);
      });
    }
  }, error => {
    if (errorCode(error) === ACCOUNT_REQUIRED) {
      setSheet('account');
      return true;
    }
    void reload();
  });

  const openAccount = () => {
    setSheet(null);
    navigation.navigate('SettlementAccount');
  };

  const sheetProps = sheet === 'account'
    ? { title: '정산 계좌를 등록해 주세요', lines: ['입금받을 계좌가 있어야', '견적을 보낼 수 있어요'],
      confirm: '계좌 등록하기', cancel: '나중에 하기', onConfirm: openAccount }
    : { title: editing ? '견적을 고칠까요?' : '견적을 보낼까요?', confirm: submit, cancel: '더 고치기', onConfirm: () => void send(),
      lines: [`${shortArea(startArea)} → ${shortArea(endArea)}, ${won(price ?? 0)}`,
        editing ? '고치면 고객이 바로 확인할 수 있어요' : '보내면 고객이 바로 확인할 수 있어요'] };

  return (
    <Screen
      header={<BackHeader title={title} />}
      footer={<Button label={submit} disabled={disabled || priceError(price) !== null || unchanged} onPress={() => setSheet('confirm')} />}
    >
      {disabled && <Notice lines={closedReason(detail)} />}
      <PriceCard title="이사 총금액" hint="이사찜 수수료를 뺀 금액이 입금돼요" price={price} onChange={setPrice} disabled={disabled} />
      <TextCard title="고객에게 보낼 설명" placeholder="예) 포장, 사다리차가 포함된 금액이에요" value={message} onChange={setMessage}
        maxLength={MAX_MESSAGE} disabled={disabled} />
      <Notice lines={['견적은 무료로 보낼 수 있어요', '전화번호나 계좌번호를 적으면 가려져서 보내져요']} />
      {/* 시트를 하나만 두고 내용을 바꾼다. iOS는 시트를 닫으면서 다른 시트를 열지 못할 때가 있다. */}
      {sheet && <ConfirmSheet {...sheetProps} busy={busy} disabled={sheet === 'confirm' && disabled} onClose={() => setSheet(null)} />}
    </Screen>
  );
}
