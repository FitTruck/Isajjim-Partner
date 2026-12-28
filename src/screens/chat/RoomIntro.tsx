import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDayWithWeekday, parseDay, won } from '../../domain/format';
import { quoteBadge } from '../../domain/quote';
import type { ChatQuote } from '../../types/chat';
import { Card, Route, Rows } from '../../ui/Card';
import { useAppNavigation } from '../../ui/Screen';
import { color, text } from '../../ui/theme';

export function LineText({ children }: { children: string }) {
  return (
    <View style={styles.divider}>
      <View style={styles.line} />
      <Text style={[text.caption, styles.lineText]}>{children}</Text>
      <View style={styles.line} />
    </View>
  );
}

function QuoteSummary({ quote }: { quote: ChatQuote }) {
  const navigation = useAppNavigation();
  // 채팅에는 이미 보낸 견적만 오므로 canSendQuote를 쓰는 RECEIVED는 없다.
  const status = quoteBadge({ status: quote.status, canSendQuote: false }).label;
  return (
    <Card outlined>
      <View style={styles.top}>
        <View style={styles.fill}><Route from={quote.startArea} to={quote.endArea} /></View>
        <Pressable accessibilityRole="button" accessibilityLabel="견적 상세 정보" hitSlop={8}
          onPress={() => navigation.navigate('QuoteDetail', { quoteRequestId: quote.quoteRequestId })}
          style={({ pressed }) => [styles.detail, pressed && styles.pressed]}>
          <Text style={[text.rowStrong, styles.detailText]}>상세 정보</Text>
        </Pressable>
      </View>
      <View>
        <Rows rows={[{ label: '이사 날짜', value: formatDayWithWeekday(parseDay(quote.movingDate)) }]} />
        <Text style={[text.caption, styles.status]}>{status}</Text>
      </View>
      <Rows rows={[{ label: '견적 금액', value: quote.price == null ? '-' : won(quote.price) }]} />
    </Card>
  );
}

/** 대화 맨 위의 첫 날짜, 견적, 안내. */
export function RoomIntro({ day, quote }: { day?: string; quote?: ChatQuote }) {
  return (
    <View style={styles.intro}>
      {day && <LineText>{day}</LineText>}
      {quote && <QuoteSummary quote={quote} />}
      <LineText>직접 거래는 금지돼요. 결제는 꼭 앱에서 받아 주세요</LineText>
      <LineText>연락처와 계좌번호는 예약 전까지 가려져요</LineText>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 20 },
  fill: { flex: 1 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1, backgroundColor: color.line },
  lineText: { flexShrink: 1, fontFamily: 'Pretendard-Medium', color: color.hint, textAlign: 'center' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detail: { borderRadius: 10, backgroundColor: color.gray, paddingHorizontal: 10, paddingVertical: 5 },
  detailText: { color: color.strong },
  pressed: { opacity: 0.68 },
  status: { color: color.strong, textAlign: 'right', marginTop: 2 },
});
