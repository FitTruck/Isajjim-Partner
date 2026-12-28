import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { won } from '../../domain/format';
import { color, text } from '../../ui/theme';

export function AmountRow({ label, amount }: { label: string; amount: number }) {
  return (
    <View style={styles.row}>
      <Text style={[text.row, styles.label]}>{label}</Text>
      <Text style={[text.cardTitle, styles.amount]}>{won(amount)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  label: { color: color.body },
  amount: { flex: 1, textAlign: 'right' },
});
