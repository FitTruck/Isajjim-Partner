import React from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getQuoteDetail } from '../../api/quoteApi';
import { belongings } from '../../domain/estimate';
import { useLoad } from '../../hooks/useLoad';
import type { RootStackParamList } from '../../types/navigation';
import { Card } from '../../ui/Card';
import { BackHeader, Empty, LoadError, Loading, Screen } from '../../ui/Screen';
import { BelongingList } from './BelongingList';

export default function Belongings({ route }: NativeStackScreenProps<RootStackParamList, 'Belongings'>) {
  const { quoteRequestId } = route.params;
  const { data, error, refreshing, refresh, reload } = useLoad(() => getQuoteDetail(quoteRequestId), quoteRequestId);
  const items = data && belongings(data.estimate);
  return (
    <Screen header={<BackHeader title="이삿짐 전체 보기" />} refreshing={refreshing} onRefresh={refresh}>
      {items ? (items.length > 0 ? <Card><BelongingList items={items} /></Card> : <Empty title="등록된 이삿짐이 없어요" />)
        : error ? <LoadError error={error} retry={() => void reload()} /> : <Loading />}
    </Screen>
  );
}
