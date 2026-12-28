import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { locationView } from '../../domain/estimate';
import type { Estimate, MoveLocation, QuoteRequest } from '../../types/quote';
import { Card } from '../../ui/Card';
import { color, text } from '../../ui/theme';

const startMarker = require('../../../assets/icons/timeline-start.svg');
const endMarker = require('../../../assets/icons/timeline-end.svg');
const line = require('../../../assets/icons/timeline-line.svg');

interface StopProps { label: string; location: MoveLocation; reserved: boolean; start?: boolean }

function Stop({ label, location, reserved, start }: StopProps) {
  const { address, detail, facts } = locationView(location, reserved);
  return (
    <View style={styles.stop}>
      <View style={start ? styles.startColumn : styles.endColumn}>
        {start && <Image source={line} contentFit="fill" style={styles.line} />}
        <Image source={start ? startMarker : endMarker} style={styles.marker} />
      </View>
      <View style={[styles.details, start && styles.beforeNext]}>
        <View style={styles.address}>
          <Text style={[text.caption, styles.muted]}>{label}</Text>
          <Text style={text.navTitle}>{address}</Text>
          {detail !== '' && <Text style={[text.row, styles.muted]}>{detail}</Text>}
        </View>
        <View style={styles.facts}>
          {facts.map(fact => (
            <View key={fact.label} style={styles.fact}>
              <Text style={[text.caption, styles.muted]}>{fact.label}</Text>
              <Text style={text.rowStrong}>{fact.value}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/** 고객이 장소를 다 적지 않았으면 요청에 담긴 지역만 보여준다. */
export function LocationsCard({ request, estimate }: { request: QuoteRequest; estimate: Estimate }) {
  // 완료된 이사에는 상세 주소가 없지만, 예약 뒤에 보인다는 안내도 맞지 않는다.
  const reserved = request.status === 'SELECTED' || request.status === 'COMPLETED';
  return (
    <Card title="이사 장소">
      <View style={styles.stops}>
        <Stop start label="출발지" reserved={reserved} location={estimate.startLocation ?? { address: request.startArea }} />
        <Stop label="도착지" reserved={reserved} location={estimate.endLocation ?? { address: request.endArea }} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  stops: { marginTop: 4 },
  stop: { flexDirection: 'row', gap: 8 },
  startColumn: { width: 18 },
  endColumn: { width: 12 },
  marker: { width: 12, height: 18 },
  // 위아래로 4씩 넘겨 두 동그라미에 닿게 한다.
  line: { position: 'absolute', left: 0, top: 14, bottom: -4, width: 12 },
  details: { flex: 1, gap: 12 },
  beforeNext: { paddingBottom: 20 },
  address: { gap: 4 },
  facts: { flexDirection: 'row', gap: 8 },
  fact: { flex: 1, gap: 2 },
  muted: { color: color.body },
});
