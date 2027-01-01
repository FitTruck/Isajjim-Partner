import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { errorCode } from '../api/errors';
import { getMyApplication, getMyProfile } from '../api/partnerApi';
import { getQuoteRequests, getSchedule } from '../api/quoteApi';
import { formatDayWithWeekday, parseDay, toIsoDate, today } from '../domain/format';
import { quoteStatus } from '../domain/quote';
import { useLoad } from '../hooks/useLoad';
import type { QuoteRequest } from '../types/quote';
import { PartnerBrand } from '../ui/Brand';
import { Button } from '../ui/Button';
import { Card, QuoteCard } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { NotificationBell } from '../ui/NotificationBell';
import { LoadError, Loading, Screen, useAppNavigation } from '../ui/Screen';
import { color, text } from '../ui/theme';
import { AmountRow } from './my/AmountRow';
import { getPendingPayout } from './my/payout';
import { loadNewRequests } from './quote/newRequests';

async function loadHome() {
  const date = toIsoDate(today());
  const [profile, moves, requests, payout] = await Promise.all([
    getMyProfile(), getSchedule(date, date), loadNewRequests(getQuoteRequests), getPendingPayout(),
  ]);
  return { companyName: profile.companyName, moves, requests, payout };
}

/** 쓰는 사이 승인이 취소되면 업체 API가 모두 막힌다. */
async function approvalRevoked(error: unknown) {
  return errorCode(error) === 'COMMON-004' && (await getMyApplication())?.approvalStatus !== 'APPROVED';
}

export default function Home() {
  const navigation = useAppNavigation();
  const { data, error, refreshing, refresh, reload } = useLoad(async () => {
    try {
      return await loadHome();
    } catch (reason) {
      if (await approvalRevoked(reason)) navigation.reset({ index: 0, routes: [{ name: 'Gate' }] });
      throw reason;
    }
  });
  return (
    <Screen tab header={<HomeHeader />} onRefresh={refresh} refreshing={refreshing}>
      {data ? (
        <>
          <Text accessibilityRole="header" numberOfLines={1} style={text.pageTitle}>{data.companyName}</Text>
          <TodaySection moves={data.moves} />
          <RequestSection requests={data.requests} />
          <PayoutSection amount={data.payout} />
        </>
      ) : error ? <LoadError error={error} retry={reload} /> : <Loading />}
    </Screen>
  );
}

function HomeHeader() {
  return (
    <View style={styles.header}>
      <PartnerBrand />
      <NotificationBell />
    </View>
  );
}

function SectionTitle({ title, onPress }: { title: string; onPress?: () => void }) {
  if (!onPress) return <Text accessibilityRole="header" style={text.cardTitle}>{title}</Text>;
  return (
    <Pressable accessibilityRole="button" hitSlop={8} onPress={onPress} style={({ pressed }) => [styles.title, pressed && styles.pressed]}>
      <Text style={text.cardTitle}>{title}</Text>
      <Icon name="chevron-right" color={color.faint} />
    </Pressable>
  );
}

function EmptyCard({ children }: { children: string }) {
  return <Card><Text style={[text.row, styles.muted]}>{children}</Text></Card>;
}

function TodaySection({ moves }: { moves: QuoteRequest[] }) {
  const navigation = useAppNavigation();
  return (
    <>
      <SectionTitle title={moves.length ? `오늘 이사 ${moves.length}건` : '오늘 이사'} />
      {!moves.length && <EmptyCard>오늘은 예정된 이사가 없어요</EmptyCard>}
      {moves.map(move => (
        <QuoteCard key={move.quoteRequestId} request={move} status={formatDayWithWeekday(parseDay(move.movingDate))}>
          <Button kind="gray" height={48} label="이사 일정 보기" onPress={() => navigation.navigate('Schedule', undefined, { pop: true })} />
        </QuoteCard>
      ))}
    </>
  );
}

function RequestSection({ requests }: { requests: QuoteRequest[] }) {
  const navigation = useAppNavigation();
  const [first] = requests;
  const openList = () => navigation.navigate('Requests', { tab: 'new' }, { pop: true });
  if (!first) {
    return <><SectionTitle title="새 견적 요청" onPress={openList} /><EmptyCard>새로 들어온 견적 요청이 없어요</EmptyCard></>;
  }
  const { before = '', strong = '', after = '' } = quoteStatus(first);
  return (
    <>
      <SectionTitle title={`새 견적 요청 ${requests.length}`} onPress={openList} />
      <QuoteCard request={first} status={before + strong + after}
        onPress={() => navigation.navigate('QuoteDetail', { quoteRequestId: first.quoteRequestId })} />
    </>
  );
}

function PayoutSection({ amount }: { amount: number }) {
  const navigation = useAppNavigation();
  const open = () => navigation.navigate('Settlements');
  return (
    <>
      <SectionTitle title="정산" onPress={open} />
      <Card onPress={open}>
        <AmountRow label="입금 예정 금액" amount={amount} />
        <Text style={[text.row, styles.muted]}>앱 결제 금액은 이사 완료 후 3영업일 안에 입금돼요</Text>
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 16 },
  title: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4 },
  pressed: { opacity: 0.68 },
  muted: { color: color.body },
});
