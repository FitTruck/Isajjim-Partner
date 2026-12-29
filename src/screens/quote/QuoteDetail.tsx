import React, { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { declineRequest, getQuoteDetail, requestCompletion, withdrawQuote } from '../../api/quoteApi';
import { useAction } from '../../hooks/useAction';
import { useLoad } from '../../hooks/useLoad';
import type { RootStackParamList } from '../../types/navigation';
import type { QuoteDetail as Detail } from '../../types/quote';
import { Button } from '../../ui/Button';
import { BackHeader, LoadError, Loading, Screen } from '../../ui/Screen';
import { ConfirmSheet } from '../../ui/Sheet';
import { saveCompletionRequested, wasCompletionRequested } from '../../utils/completionRequests';
import { DetailCards } from './DetailCards';
import { detailView, isExpired, type DetailAction, type DetailButton } from './detailView';

type SheetAction = Extract<DetailAction, 'decline' | 'withdraw' | 'request-completion'>;

function sheetText(action: SheetAction, { request }: Detail) {
  // 기한이 지난 요청에는 다시 보낼 수 있다고 적지 않는다.
  const again = (line: string) => isExpired(request) ? [] : [line];
  switch (action) {
    case 'decline':
      return { title: '이 요청을 넘길까요?', confirm: '요청 넘기기', cancel: '취소',
        lines: ['고객에게는 알리지 않아요', ...again('기한 안에는 다시 견적을 보낼 수 있어요')] };
    case 'withdraw':
      return { title: '견적을 거둘까요?', confirm: '견적 거두기', cancel: '그대로 두기',
        lines: ['고객이 이 견적을 볼 수 없게 돼요', request.canSendQuote && !isExpired(request)
          ? '기한 안에는 다시 보낼 수 있어요' : '기한이 지나서 거두면 다시 보낼 수 없어요'] };
    case 'request-completion':
      return { title: '이사를 마쳤나요?', confirm: '완료 요청하기', cancel: '아직이에요',
        lines: ['고객에게 이사 완료를 눌러 달라고 알려요', '빠진 짐이 없는지 확인해 주세요'] };
  }
}

export default function QuoteDetail({ route, navigation }: NativeStackScreenProps<RootStackParamList, 'QuoteDetail'>) {
  const { quoteRequestId } = route.params;
  const [sheet, setSheet] = useState<SheetAction | null>(null);
  const [version, setVersion] = useState(0);
  // 예약 중에만 허용된 이름과 주소는 화면을 떠나거나 같은 견적의 알림을 열면 다시 확인한다.
  useFocusEffect(useCallback(() => {
    const invalidate = () => {
      setSheet(null);
      setVersion(previous => previous + 1);
    };
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') invalidate();
    });
    return () => {
      subscription.remove();
      invalidate();
    };
  }, [route.params]));
  const { busy, run } = useAction();
  const { data, error, refreshing, refresh, reload } = useLoad(async () => {
    const [detail, completionRequested] = await Promise.all([getQuoteDetail(quoteRequestId), wasCompletionRequested(quoteRequestId)]);
    return { detail, completionRequested };
  }, `${quoteRequestId}:${version}`);
  const view = data && detailView(data.detail, data.completionRequested);

  const press = (action: DetailAction) => {
    switch (action) {
      case 'write': return navigation.navigate('QuoteWrite', { quoteRequestId });
      case 'price-change': return navigation.navigate('PriceChange', { quoteRequestId });
      case 'cancel': return navigation.navigate('CancelReservation', { quoteRequestId });
      default: return setSheet(action);
    }
  };

  const renderButton = ({ label, action, kind }: DetailButton) =>
    <Button key={action} label={label} kind={kind} onPress={() => press(action)} />;

  const confirm = (action: SheetAction) => run(async () => {
    if (action === 'decline') {
      await declineRequest(quoteRequestId);
      setSheet(null);
      if (navigation.isFocused()) navigation.goBack();
      return;
    }
    if (action === 'withdraw') await withdrawQuote(quoteRequestId);
    else {
      await requestCompletion(quoteRequestId);
      // 요청은 이미 갔다. 기기에 적지 못해도 실패로 알리지 않는다.
      await saveCompletionRequested(quoteRequestId).catch(cause => console.warn('Could not save the completion request:', cause));
    }
    setSheet(null);
    await reload();
  }, () => { void reload(); });

  return (
    <Screen
      header={<BackHeader title={view?.title ?? ''} />} refreshing={refreshing} onRefresh={refresh}
      footer={view && view.buttons.length > 0 && view.buttons.map(renderButton)}
    >
      {data && view ? <DetailCards detail={data.detail} view={view} reload={reload} />
        : error ? <LoadError error={error} retry={() => void reload()} /> : <Loading />}
      {view?.inlineButtons?.map(renderButton)}
      {data && sheet && (
        <ConfirmSheet {...sheetText(sheet, data.detail)} busy={busy} onConfirm={() => void confirm(sheet)} onClose={() => setSheet(null)} />
      )}
    </Screen>
  );
}
