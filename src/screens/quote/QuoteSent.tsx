import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { getQuoteDetail } from '../../api/quoteApi';
import { formatDayWithWeekday, parseDay, shortArea, won } from '../../domain/format';
import { SCALE_LABELS } from '../../domain/quote';
import { useLoad } from '../../hooks/useLoad';
import type { RootStackParamList } from '../../types/navigation';
import type { QuoteRequest } from '../../types/quote';
import { Button } from '../../ui/Button';
import { Card, Rows } from '../../ui/Card';
import { Icon } from '../../ui/Icon';
import { BackHeader, LoadError, Loading, Screen } from '../../ui/Screen';
import { color, text } from '../../ui/theme';

const sentRows = ({ startArea, endArea, movingDate, movingScale, price }: QuoteRequest) => [
  { label: '이사 장소', value: `${shortArea(startArea)} → ${shortArea(endArea)}` },
  { label: '이사 희망일', value: formatDayWithWeekday(parseDay(movingDate)) },
  { label: '이사 규모', value: SCALE_LABELS[movingScale] },
  { label: '견적 금액', value: price == null ? '-' : won(price) },
];

export default function QuoteSent({ route, navigation }: NativeStackScreenProps<RootStackParamList, 'QuoteSent'>) {
  const { quoteRequestId } = route.params;
  const { data, error, reload } = useLoad(() => getQuoteDetail(quoteRequestId), quoteRequestId);
  return (
    <Screen
      header={<BackHeader title="견적 보내기" />}
      footer={(
        <>
          <Button label="보낸 견적 보기" onPress={() => navigation.navigate('Requests', { tab: 'sent' }, { pop: true })} />
          <Button kind="text" label="홈으로 가기" onPress={() => navigation.navigate('Home', undefined, { pop: true })} />
        </>
      )}
    >
      <View style={styles.result}>
        <Icon name="check-badge" size={48} />
        <View style={styles.texts}>
          <Text accessibilityRole="header" style={[text.cardTitle, styles.center]}>견적을 보냈어요</Text>
          <Text style={[text.body, styles.center, styles.description]}>{'고객이 견적을 고르면\n알림으로 알려드려요'}</Text>
        </View>
      </View>
      {data ? <Card title="보낸 견적"><Rows rows={sentRows(data.request)} /></Card>
        : error ? <LoadError error={error} retry={() => void reload()} /> : <Loading />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  result: { alignItems: 'center', gap: 20, paddingTop: 42, paddingBottom: 24 },
  texts: { gap: 4 },
  center: { textAlign: 'center' },
  description: { fontSize: 16, color: color.body },
});
