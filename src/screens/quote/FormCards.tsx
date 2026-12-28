import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { priceError } from '../../domain/quote';
import { Card } from '../../ui/Card';
import { Input } from '../../ui/Form';
import { color, text } from '../../ui/theme';
import { editPrice, priceText } from './priceInput';

interface PriceCardProps {
  title: string;
  hint: string;
  price: number | null;
  onChange: (price: number | null) => void;
  /** 금액 범위 말고 화면에서 따로 막는 까닭. */
  error?: string | null;
  disabled?: boolean;
}

export function PriceCard({ title, hint, price, onChange, error, disabled }: PriceCardProps) {
  const problem = price == null ? null : priceError(price) ?? error;
  return (
    <Card title={title}>
      <Input
        label={title} value={priceText(price)} placeholder="금액을 입력해 주세요" keyboardType="number-pad" editable={!disabled}
        onChangeText={next => { if (!disabled) onChange(editPrice(price, next)); }}
      />
      <Text accessibilityLiveRegion="polite" style={[text.caption, problem ? styles.error : styles.hint]}>{problem ?? hint}</Text>
    </Card>
  );
}

interface TextCardProps {
  title: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  disabled?: boolean;
}

export function TextCard({ title, placeholder, value, onChange, maxLength, disabled }: TextCardProps) {
  return (
    <Card title={title}>
      <Input multiline label={title} value={value} placeholder={placeholder} maxLength={maxLength} editable={!disabled}
        onChangeText={next => { if (!disabled) onChange(next); }} />
    </Card>
  );
}

const styles = StyleSheet.create({ hint: { color: color.body }, error: { color: color.red } });
