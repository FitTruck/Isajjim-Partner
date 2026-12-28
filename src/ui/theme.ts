import { StyleSheet, type TextStyle } from 'react-native';

export const color = {
  brand: '#FF480E', red: '#FF383C', blue: '#0088FF', green: '#34C759', orange: '#FF8D28',
  black: '#000', strong: '#444', body: '#666', hint: '#888', faint: '#AAA',
  page: '#F6F6F6', card: '#FFF', notice: '#EEE', line: '#0000000D', chipLine: '#EEE', gray: '#0000000D',
} as const;

const font = (weight: 'Regular' | 'Medium' | 'SemiBold' | 'Bold', fontSize: number, lineHeight: number): TextStyle => ({
  fontFamily: `Pretendard-${weight}`, fontSize, lineHeight, letterSpacing: -fontSize / 100, color: color.black,
});

export const text = StyleSheet.create({
  display: font('Bold', 28, 36),
  pageTitle: font('Bold', 24, 32),
  sheetTitle: font('Medium', 24, 32),
  section: font('SemiBold', 22, 30),
  cardTitle: font('SemiBold', 20, 28),
  navTitle: font('Medium', 18, 26),
  itemTitle: font('SemiBold', 17, 24),
  label: font('Medium', 17, 24),
  body: font('Regular', 17, 24),
  row: font('Regular', 15, 22),
  rowStrong: font('Medium', 15, 22),
  caption: font('Regular', 13, 18),
  badge: font('SemiBold', 13, 18),
});

export const MAX_WIDTH = 620;
export const TAB_BAR_SPACE = 100;
