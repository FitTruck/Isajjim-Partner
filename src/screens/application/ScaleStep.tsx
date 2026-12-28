import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { toggle } from '../../domain/partner';
import { SCALE_LABELS } from '../../domain/quote';
import type { MovingScale } from '../../types/partner';
import { PartnerBrand } from '../../ui/Brand';
import { Button } from '../../ui/Button';
import { Notice } from '../../ui/Card';
import { CheckBox } from '../../ui/Form';
import { Screen } from '../../ui/Screen';
import { color, text } from '../../ui/theme';
import { Heading } from './Heading';

const OPTIONS: { scale: MovingScale; description: string; image: number }[] = [
  { scale: 'SMALL', description: '1톤 트럭 2대 이하 규모의 이사', image: require('../../../assets/images/small-move.png') },
  { scale: 'FAMILY', description: '1톤 트럭 3대 또는 2.5톤 트럭 이상 규모의 이사', image: require('../../../assets/images/family-move.png') },
];

interface Props {
  scales: MovingScale[];
  onChange: (scales: MovingScale[]) => void;
  onNext: () => void;
  /** 처음 신청할 때는 돌아갈 곳이 없어 넘기지 않는다. */
  onBack?: () => void;
  onLogOut: () => void;
  busy: boolean;
}

export function ScaleStep({ scales, onChange, onNext, onBack, onLogOut, busy }: Props) {
  const footer = (
    <>
      <Button label="다음" disabled={!scales.length || busy} onPress={onNext} />
      {onBack
        ? <Button kind="text" label="이전" onPress={onBack} />
        : <Button kind="text" label="로그아웃" busy={busy} onPress={onLogOut} />}
    </>
  );
  return (
    <Screen white header={<PartnerBrand />} footer={footer}>
      <Heading title={'진행 가능한 이사 규모를\n선택해 주세요'} description="할 수 있는 이사를 모두 골라 주세요" />
      <View style={styles.options}>
        {OPTIONS.map(({ scale, description, image }) => {
          const checked = scales.includes(scale);
          return (
            <Pressable
              key={scale} accessibilityRole="checkbox" accessibilityState={{ checked }}
              accessibilityLabel={`${SCALE_LABELS[scale]}, ${description}`}
              onPress={() => onChange(toggle(scales, scale))} style={[styles.option, checked && styles.checked]}
            >
              <View style={styles.top}>
                <Image source={image} style={styles.image} />
                <CheckBox checked={checked} />
              </View>
              <View style={styles.texts}>
                <Text style={text.itemTitle}>{SCALE_LABELS[scale]}</Text>
                <Text style={[text.row, styles.muted]}>{description}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Notice icon lines={['가정 이사는 운송주선사업 허가를 받았거나', '직영·가맹 계약을 맺은 업체만 신청할 수 있어요']} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  options: { gap: 16, paddingTop: 16 },
  option: { borderWidth: 1.5, borderColor: color.chipLine, borderRadius: 16, padding: 12, gap: 8 },
  checked: { borderColor: color.brand },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  image: { width: 64, height: 64 },
  texts: { gap: 4 },
  muted: { color: color.body },
});
