import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getSettlementAccount, getSettlements } from '../../api/partnerApi';
import { getQuoteDetail } from '../../api/quoteApi';
import { formatDayWithWeekday, parseDay, won } from '../../domain/format';
import { settlementBadge, settlementDate } from '../../domain/settlement';
import { useLoad } from '../../hooks/useLoad';
import type { RootStackParamList } from '../../types/navigation';
import type { SettlementAccount } from '../../types/settlement';
import { Button } from '../../ui/Button';
import { Card, MoveCard, Notice, Rows } from '../../ui/Card';
import { BackHeader, Empty, LoadError, Loading, Screen, useAppNavigation } from '../../ui/Screen';
import { AmountRow } from './AmountRow';
import { findSettlement } from './paging';

type Props = NativeStackScreenProps<RootStackParamList, 'SettlementDetail'>;

export default function SettlementDetail({ navigation, route: { params } }: Props) {
  const { quoteRequestId, settlementId } = params;
  const { data, error, refreshing, refresh, reload } = useLoad(async () => {
    const settlement = await findSettlement(params, page => getSettlements(page, undefined, 100));
    if (!settlement) return null;
    const [{ request }, account] = await Promise.all([
      getQuoteDetail(settlement.quoteRequestId), settlement.status === 'PENDING' ? getSettlementAccount() : null,
    ]);
    return { settlement, request, account };
  }, quoteRequestId === undefined ? `settlement:${settlementId}` : `quote:${quoteRequestId}`);
  const header = <BackHeader title="정산 상세" />;
  if (data === null) return (
    <Screen header={header}>
      <Empty title="정산 내역을 찾을 수 없어요" action={quoteRequestId === undefined
        ? { label: '다시 시도', onPress: reload }
        : { label: '견적 상세 보기', onPress: () => navigation.replace('QuoteDetail', { quoteRequestId }) }} />
    </Screen>
  );
  if (!data) return <Screen header={header}>{error ? <LoadError error={error} retry={reload} /> : <Loading />}</Screen>;

  const { settlement, request, account } = data;
  const { paidAmount, feeAmount, payoutAmount } = settlement;
  return (
    <Screen header={header} onRefresh={refresh} refreshing={refreshing}>
      <MoveCard badge={settlementBadge(settlement)} status={settlementDate(settlement)} from={request.startArea} to={request.endArea}
        rows={[{ label: '이사한 날', value: formatDayWithWeekday(parseDay(request.movingDate)) }]} />
      <Card title="정산 금액">
        <Rows rows={[
          { label: '고객 결제 금액', value: won(paidAmount) },
          { label: '이사찜 수수료', value: feeAmount ? `-${won(feeAmount)}` : won(0) },
        ]} />
        <AmountRow label="입금 금액" amount={payoutAmount} />
      </Card>
      {settlement.status === 'PENDING'
        ? <><AccountCard account={account} /><Notice lines={['고객이 이사 완료를 누른 날부터', '3영업일 안에 입금돼요']} /></>
        : <Notice lines={['입금이 끝난 정산이에요']} />}
    </Screen>
  );
}

function AccountCard({ account }: { account: SettlementAccount | null }) {
  const navigation = useAppNavigation();
  // 등록한 계좌가 없으면 서버는 null이 아니라 빈 객체를 보낸다.
  if (!account?.accountNumber) {
    return (
      <Card title="입금 계좌">
        <Rows rows={[{ label: '계좌', value: '아직 등록하지 않았어요' }]} />
        <Button kind="gray" height={48} label="정산 계좌 등록하기" onPress={() => navigation.navigate('SettlementAccount')} />
      </Card>
    );
  }
  return (
    <Card title="입금 계좌">
      <Rows rows={[
        { label: '은행', value: account.bankName }, { label: '계좌번호', value: account.accountNumber },
        { label: '예금주', value: account.holderName },
      ]} />
    </Card>
  );
}
