import React, { useRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Button } from '../../ui/Button';
import { color, text } from '../../ui/theme';

interface Props {
  label: string;
  /** 아직 보낼 수 없는 이유. 없으면 null. */
  error: string | null;
  /** 입력값 전체. 처음 값에서 바뀌었는지 볼 때만 쓴다. */
  value: object;
  busy: boolean;
  onPress: () => void;
}

/** 입력이 모자라면 눌리지 않는 버튼. 쓰기 시작한 뒤에는 무엇이 모자란지 함께 알려준다. */
export function SubmitButton({ label, error, value, busy, onPress }: Props) {
  const first = useRef(value).current;
  return (
    <>
      {error && value !== first && <Text accessibilityLiveRegion="polite" style={[text.caption, styles.error]}>{error}</Text>}
      <Button label={label} disabled={!!error} busy={busy} onPress={onPress} />
    </>
  );
}

const styles = StyleSheet.create({ error: { textAlign: 'center', color: color.body } });
