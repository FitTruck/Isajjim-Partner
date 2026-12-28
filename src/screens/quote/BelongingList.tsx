import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { belongings, belongingsSummary, truckSummary, type Belonging } from '../../domain/estimate';
import type { Estimate } from '../../types/quote';
import { Card, Divider } from '../../ui/Card';
import { Icon } from '../../ui/Icon';
import { color, text } from '../../ui/theme';

const PREVIEW_COUNT = 4;

/** limit을 넘기면 앞의 몇 줄만 보여준다. 합계는 항상 전체를 센다. */
export function BelongingList({ items, limit }: { items: Belonging[]; limit?: number }) {
  return (
    <View style={styles.list}>
      <View style={styles.row}>
        <Text accessibilityRole="header" style={text.navTitle}>이삿짐 정보</Text>
        <Text style={[text.body, styles.summary]}>{belongingsSummary(items)}</Text>
      </View>
      {items.slice(0, limit).map(({ name, quantity }) => (
        <View key={name} style={styles.row}>
          <Text style={[text.row, styles.name]}>{name}</Text>
          <Text style={text.row}>{quantity}개</Text>
        </View>
      ))}
    </View>
  );
}

export function BelongingsCard({ estimate, onShowAll }: { estimate: Estimate; onShowAll: () => void }) {
  const items = belongings(estimate);
  return (
    <Card title="이삿짐 정보">
      <View style={styles.sections}>
        <View style={styles.truck}>
          <Text style={[text.row, styles.strong]}>예상 운반 차량</Text>
          <Text style={text.navTitle}>{truckSummary(estimate)}</Text>
          <Text style={[text.caption, styles.muted, styles.source]}>사진으로 계산한 차량이에요</Text>
        </View>
        <Divider />
        {items.length > 0
          ? <BelongingList items={items} limit={PREVIEW_COUNT} />
          : <Text style={[text.row, styles.muted]}>등록된 이삿짐이 없어요</Text>}
      </View>
      {items.length > PREVIEW_COUNT && (
        <View style={styles.more}>
          <Divider />
          <Pressable accessibilityRole="button" onPress={onShowAll} style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}>
            <Text style={[text.rowStrong, styles.muted]}>이삿짐 전체 보기</Text>
            <Icon name="chevron-right" size={20} color={color.body} />
          </Pressable>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  sections: { gap: 16, marginTop: 4 },
  truck: { gap: 4 },
  source: { marginTop: 4 },
  list: { gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  summary: { fontSize: 16, color: color.body },
  name: { flex: 1, color: color.strong },
  strong: { color: color.strong },
  muted: { color: color.body },
  // 카드의 안쪽 여백을 지나 가장자리까지 닿는 줄.
  more: { marginHorizontal: -16, marginTop: 4, marginBottom: -16 },
  moreButton: { minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pressed: { opacity: 0.68 },
});
