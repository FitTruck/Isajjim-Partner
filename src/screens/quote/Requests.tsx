import React, { useState, type ReactElement } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getQuoteRequests } from '../../api/quoteApi';
import { usePages } from '../../hooks/usePages';
import type { RootStackParamList } from '../../types/navigation';
import type { QuoteRequest, QuoteStatus } from '../../types/quote';
import { QuoteCard } from '../../ui/Card';
import { Chips } from '../../ui/Form';
import { Screen, TabHeader, useAppNavigation } from '../../ui/Screen';
import { closedPages } from './closedPages';
import { PagedList } from './PagedList';

type Tab = NonNullable<NonNullable<RootStackParamList['Requests']>['tab']>;

const EMPTY: Record<Tab, { title: string; description?: string }> = {
  new: { title: '받은 견적 요청이 없어요', description: '요청이 오면 알림으로 알려드려요' },
  sent: { title: '보낸 견적이 없어요' },
  closed: { title: '마감된 요청이 없어요' },
};

const idOf = (request: QuoteRequest) => request.quoteRequestId;

const loadStatus = (status: QuoteStatus) => async (page: number) => {
  const { content, last, totalElements } = await getQuoteRequests(status, page);
  return { items: content, last, total: totalElements };
};
const loadNew = loadStatus('RECEIVED');
const loadSent = loadStatus('SENT');

const withCount = (label: string, count?: number) => count == null ? label : `${label} ${count}`;

export default function Requests({ route, navigation }: NativeStackScreenProps<RootStackParamList, 'Requests'>) {
  const tab = route.params?.tab ?? 'new';
  const received = usePages(loadNew, idOf);
  const sent = usePages(loadSent, idOf);
  const tabs = (
    <Chips<Tab>
      kind="tabs" selected={[tab]} onPress={next => navigation.setParams({ tab: next })}
      options={[
        { value: 'new', label: withCount('받은 요청', received.total) },
        { value: 'sent', label: withCount('보낸 견적', sent.total) },
        { value: 'closed', label: '마감' },
      ]}
    />
  );
  return (
    <Screen tab scroll={false} header={<TabHeader title="견적 요청" />}>
      {tab === 'closed'
        ? <ClosedRequests header={tabs} />
        : <RequestList key={tab} tab={tab} header={tabs} pages={tab === 'new' ? received : sent} />}
    </Screen>
  );
}

/** 목록 세 개를 합쳐야 하므로 마감 탭을 열었을 때만 불러온다. */
function ClosedRequests({ header }: { header: ReactElement }) {
  const [load] = useState(() => closedPages(getQuoteRequests));
  const pages = usePages(load, idOf);
  return <RequestList tab="closed" header={header} pages={pages} />;
}

interface ListProps { tab: Tab; header: ReactElement; pages: ReturnType<typeof usePages<QuoteRequest>> }

function RequestList({ tab, header, pages }: ListProps) {
  const navigation = useAppNavigation();
  return (
    <PagedList
      {...pages} header={header} empty={EMPTY[tab]} keyOf={idOf}
      renderItem={request => (
        <QuoteCard request={request} onPress={() => navigation.navigate('QuoteDetail', { quoteRequestId: request.quoteRequestId })} />
      )}
    />
  );
}
