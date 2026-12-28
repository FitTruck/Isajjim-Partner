import React, { useRef } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';
import { getSettlements } from '../../api/partnerApi';
import { getQuoteRequests } from '../../api/quoteApi';
import { formatDayWithWeekday, parseDay, won } from '../../domain/format';
import { settlementBadge, settlementDate } from '../../domain/settlement';
import { useLoad } from '../../hooks/useLoad';
import { usePages } from '../../hooks/usePages';
import type { QuoteRequest } from '../../types/quote';
import type { Settlement } from '../../types/settlement';
import { Card, MoveCard } from '../../ui/Card';
import { BackHeader, Empty, LoadError, Loading, Screen, useAppNavigation, useListContent } from '../../ui/Screen';
import { color, text } from '../../ui/theme';
import { findMoves } from './paging';
import { getPendingPayout } from './payout';

const MOVE_PAGE_SIZE = 100;

interface Item { settlement: Settlement; move?: QuoteRequest }

function useSettlements() {
  // 끝난 이사는 바뀌지 않으므로 한 번 찾은 것은 다시 부르지 않는다.
  const moves = useRef<ReadonlyMap<number, QuoteRequest>>(new Map());
  return usePages<Item>(async page => {
    const { content, last } = await getSettlements(page);
    const missing = content.map(item => item.quoteRequestId).filter(id => !moves.current.has(id));
    const found = await findMoves(missing, movePage => getQuoteRequests('COMPLETED', movePage, MOVE_PAGE_SIZE));
    moves.current = new Map([...moves.current, ...found]);
    return { last, items: content.map(settlement => ({ settlement, move: moves.current.get(settlement.quoteRequestId) })) };
  }, item => item.settlement.settlementId);
}

export default function Settlements() {
  const list = useSettlements();
  const pending = useLoad(getPendingPayout);
  const contentStyle = useListContent();
  const refresh = () => { list.refresh(); pending.refresh(); };
  return (
    <Screen header={<BackHeader title="정산 내역" />} scroll={false}>
      {!list.items ? (list.error ? <LoadError error={list.error} retry={refresh} /> : <Loading />) : (
        <FlatList
          data={list.items} keyExtractor={item => String(item.settlement.settlementId)}
          renderItem={({ item }) => <SettlementCard {...item} />}
          contentContainerStyle={contentStyle} showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={refresh} tintColor={color.brand} />}
          onEndReached={list.loadMore} onEndReachedThreshold={0.5}
          ListHeaderComponent={<PendingCard amount={pending.data} />}
          ListEmptyComponent={<Empty title="아직 정산 내역이 없어요" description="고객이 이사 완료를 누르면 여기에 보여요" />}
          ListFooterComponent={list.loadingMore ? <ActivityIndicator accessibilityLabel="더 불러오는 중" color={color.brand} /> : null}
        />
      )}
    </Screen>
  );
}

function PendingCard({ amount }: { amount?: number }) {
  return (
    <Card>
      <View style={{ gap: 4 }}>
        <Text style={[text.row, { color: color.body }]}>입금 예정 금액</Text>
        <Text style={text.section}>{amount === undefined ? '-' : won(amount)}</Text>
      </View>
    </Card>
  );
}

function SettlementCard({ settlement, move }: Item) {
  const navigation = useAppNavigation();
  return (
    <MoveCard
      badge={settlementBadge(settlement)} status={settlementDate(settlement)} from={move?.startArea ?? '-'} to={move?.endArea ?? '-'}
      rows={[
        { label: '이사한 날', value: move ? formatDayWithWeekday(parseDay(move.movingDate)) : '-' },
        { label: '입금 금액', value: won(settlement.payoutAmount) },
      ]}
      onPress={() => navigation.navigate('SettlementDetail', { settlementId: settlement.settlementId })}
    />
  );
}
