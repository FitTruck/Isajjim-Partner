import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { color, text } from '../../ui/theme';

export function Heading({ title, description, center }: { title: string; description: string; center?: boolean }) {
  return (
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={[text.display, center && styles.center]}>{title}</Text>
      <Text style={[text.row, styles.muted, center && styles.center]}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { gap: 8, paddingTop: 8 },
  center: { textAlign: 'center' },
  muted: { color: color.body },
});
