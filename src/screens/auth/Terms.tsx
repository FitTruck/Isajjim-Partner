import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAction } from '../../hooks/useAction';
import { PartnerBrand } from '../../ui/Brand';
import { Button } from '../../ui/Button';
import { CheckBox } from '../../ui/Form';
import { Icon } from '../../ui/Icon';
import { Screen } from '../../ui/Screen';
import { color, text } from '../../ui/theme';
import { Heading } from '../application/Heading';
import { openDocument, PRIVACY_URL, TERMS_URL } from './documents';

const ITEMS = [
  { key: 'age', label: '[필수] 만 14세 이상입니다', url: null },
  { key: 'terms', label: '[필수] 서비스 이용약관 동의', url: TERMS_URL },
] as const;

interface Props {
  onAgree: () => Promise<void>;
  onCancel: () => void;
}

export function Terms({ onAgree, onCancel }: Props) {
  const [checked, setChecked] = useState({ age: false, terms: false });
  const { busy, run } = useAction();
  const ready = checked.age && checked.terms;
  const footer = (
    <>
      <Button label="동의하고 시작하기" disabled={!ready} busy={busy} onPress={() => run(onAgree)} />
      <Button kind="text" label="로그인으로 돌아가기" disabled={busy} onPress={onCancel} />
    </>
  );
  return (
    <Screen white header={<PartnerBrand />} footer={footer}>
      <Heading title={'이사찜 이용을 위해\n약관에 동의해 주세요'} description="서비스를 시작하기 전에 필요한 내용을 확인해 주세요" />
      <View>
        {ITEMS.map(({ key, label, url }) => (
          <View key={key} style={styles.row}>
            <Pressable
              accessibilityRole="checkbox" accessibilityState={{ checked: checked[key], disabled: busy }} disabled={busy}
              onPress={() => setChecked(current => ({ ...current, [key]: !current[key] }))} style={styles.option}
            >
              <CheckBox checked={checked[key]} />
              <Text style={[text.label, styles.label]}>{label}</Text>
            </Pressable>
            {url && (
              <Pressable accessibilityRole="link" accessibilityLabel={`${label} 내용 보기`} hitSlop={12} onPress={() => openDocument(url)}>
                <Icon name="chevron-right" color={color.faint} />
              </Pressable>
            )}
          </View>
        ))}
        <Pressable accessibilityRole="link" style={styles.option} onPress={() => openDocument(PRIVACY_URL)}>
          <Text style={[text.label, styles.label]}>개인정보 처리방침 보기</Text>
          <Icon name="chevron-right" color={color.faint} />
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  option: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 },
  label: { flexShrink: 1, color: color.strong },
});
