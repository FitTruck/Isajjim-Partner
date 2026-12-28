import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { shortArea } from '../domain/format';
import { quoteBadge, quoteRows, quoteStatus, type Badge as BadgeData, type InfoRow, type Status, type Tone } from '../domain/quote';
import type { QuoteRequest } from '../types/quote';
import { Icon } from './Icon';
import { color, text } from './theme';

const TONES: Record<Tone, { color: string; backgroundColor: string }> = {
  brand: { color: color.brand, backgroundColor: '#FF480E1F' },
  gray: { color: color.body, backgroundColor: color.notice },
  blue: { color: color.blue, backgroundColor: '#0088FF29' },
  green: { color: color.green, backgroundColor: '#34C75929' },
  orange: { color: color.orange, backgroundColor: '#FF8D2829' },
};

export function Badge({ label, tone }: BadgeData) {
  return (
    <View style={[styles.badge, { backgroundColor: TONES[tone].backgroundColor }]}>
      <Text style={[text.badge, { color: TONES[tone].color }]}>{label}</Text>
    </View>
  );
}

interface CardProps { title?: string; outlined?: boolean; onPress?: () => void; children: ReactNode }

/** outlined: 흰 배경 화면에서 쓰는 테두리 카드. */
export function Card({ title, outlined, onPress, children }: CardProps) {
  const style = [styles.card, outlined && styles.outlined];
  const content = <>{title ? <Text style={text.cardTitle}>{title}</Text> : null}{children}</>;
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [style, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

export function Rows({ rows }: { rows: InfoRow[] }) {
  return (
    <>
      {rows.map(({ label, value }) => (
        <View key={label} style={styles.row}>
          <Text style={[text.row, styles.muted]}>{label}</Text>
          <Text style={[text.rowStrong, styles.value]}>{value}</Text>
        </View>
      ))}
    </>
  );
}

function Area({ address }: { address: string }) {
  const words = shortArea(address).split(' ');
  return (
    <View style={styles.area}>
      {words.map((word, index) => <Text key={index} style={text.cardTitle}>{word}</Text>)}
    </View>
  );
}

export function Route({ from, to }: { from: string; to: string }) {
  return (
    <View style={styles.route} accessible accessibilityLabel={`${from}에서 ${to}까지`}>
      <Area address={from} />
      <Icon name="arrow-right" />
      <Area address={to} />
    </View>
  );
}

interface MoveCardProps {
  badge: BadgeData;
  /** 문자열이면 회색으로, Status면 strong만 강조해서 그린다. */
  status?: Status | string;
  from: string;
  to: string;
  rows: InfoRow[];
  onPress?: () => void;
  children?: ReactNode;
}

export function MoveCard({ badge, status = '', from, to, rows, onPress, children }: MoveCardProps) {
  const { before, strong, after } = typeof status === 'string' ? { before: status, strong: '', after: '' } : status;
  return (
    <Card onPress={onPress}>
      <View style={styles.top}>
        <Badge {...badge} />
        <Text style={[text.row, styles.muted, styles.shrink]}>
          {before}{strong ? <Text style={styles.strong}>{strong}</Text> : null}{after}
        </Text>
      </View>
      <Route from={from} to={to} />
      <Rows rows={rows} />
      {children}
    </Card>
  );
}

type QuoteCardProps = { request: QuoteRequest } & Partial<Pick<MoveCardProps, 'status' | 'rows' | 'onPress' | 'children'>>;

/** 견적 요청 하나를 상태에 맞게 보여주는 카드. status와 rows는 화면이 다르게 적을 때만 넘긴다. */
export function QuoteCard({ request, status, rows, ...rest }: QuoteCardProps) {
  return (
    <MoveCard badge={quoteBadge(request)} status={status ?? quoteStatus(request)} from={request.startArea} to={request.endArea}
      rows={rows ?? quoteRows(request)} {...rest} />
  );
}

/** 안내 문구. 한 줄에 한 문장씩 넘긴다. */
export function Notice({ lines, icon }: { lines: string[]; icon?: boolean }) {
  return (
    <View style={[styles.notice, icon && styles.noticeOnWhite]}>
      {icon && <Icon name="info" size={20} />}
      <Text style={[text.rowStrong, styles.muted, styles.shrink]}>{lines.join('\n')}</Text>
    </View>
  );
}

export function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  card: { backgroundColor: color.card, borderRadius: 20, padding: 16, gap: 12 },
  outlined: { borderWidth: 1, borderColor: color.line },
  pressed: { opacity: 0.68 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  strong: { color: color.brand, fontFamily: 'Pretendard-SemiBold' },
  route: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  area: { flexDirection: 'row', flexShrink: 1, flexWrap: 'wrap', columnGap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  value: { flex: 1, textAlign: 'right' },
  muted: { color: color.body },
  shrink: { flexShrink: 1 },
  notice: { backgroundColor: color.notice, borderRadius: 16, padding: 12, flexDirection: 'row', gap: 8 },
  noticeOnWhite: { backgroundColor: color.page },
  divider: { height: 1, backgroundColor: color.line },
});
