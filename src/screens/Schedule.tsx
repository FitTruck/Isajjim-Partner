import React, { useState, type ReactElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { getQuoteRequests } from '../api/quoteApi';
import type { DayGroup } from '../domain/quote';
import { useLoad } from '../hooks/useLoad';
import { usePages } from '../hooks/usePages';
import type { QuoteRequest } from '../types/quote';
import { QuoteCard } from '../ui/Card';
import { Chips } from '../ui/Form';
import { Screen, TabHeader, useAppNavigation } from '../ui/Screen';
import { text } from '../ui/theme';
import { PagedList } from './quote/PagedList';
import { completedDays, loadUpcoming } from './quote/scheduleDays';

type Tab = 'upcoming' | 'completed';

const dayKey = ({ day }: DayGroup<QuoteRequest>) => day;
const renderDay = (group: DayGroup<QuoteRequest>) => <Day {...group} />;

async function loadCompleted(page: number) {
  const { content, last } = await getQuoteRequests('COMPLETED', page);
  return { items: content, last };
}

export default function Schedule() {
  const [tab, setTab] = useState<Tab>('upcoming');
  const { data: days, ...upcoming } = useLoad(() => loadUpcoming(getQuoteRequests));
  const count = days?.reduce((sum, { items }) => sum + items.length, 0);
  const tabs = (
    <Chips<Tab>
      kind="tabs" selected={[tab]} onPress={setTab}
      options={[{ value: 'upcoming', label: count == null ? '예정' : `예정 ${count}` }, { value: 'completed', label: '완료' }]}
    />
  );
  return (
    <Screen tab scroll={false} header={<TabHeader title="이사 일정" />}>
      {tab === 'completed'
        ? <Completed header={tabs} />
        : (
          <PagedList
            {...upcoming} items={days} header={tabs} keyOf={dayKey} renderItem={renderDay}
            empty={{ title: '예정된 이사가 없어요', description: '고객이 견적을 고르면 여기에 보여요' }}
          />
        )}
    </Screen>
  );
}

function Completed({ header }: { header: ReactElement }) {
  const { items, ...pages } = usePages(loadCompleted, request => request.quoteRequestId);
  return (
    <PagedList
      {...pages} items={items && completedDays(items)} header={header} keyOf={dayKey} renderItem={renderDay}
      empty={{ title: '완료한 이사가 없어요' }}
    />
  );
}

function Day({ title, items }: DayGroup<QuoteRequest>) {
  const navigation = useAppNavigation();
  function open({ status, quoteRequestId }: QuoteRequest) {
    if (status === 'COMPLETED') navigation.navigate('SettlementDetail', { quoteRequestId });
    else navigation.navigate('QuoteDetail', { quoteRequestId });
  }
  return (
    <View style={styles.day}>
      <Text accessibilityRole="header" style={text.cardTitle}>{title}</Text>
      {items.map(request => (
        <QuoteCard key={request.quoteRequestId} request={request} onPress={() => open(request)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ day: { gap: 16 } });
