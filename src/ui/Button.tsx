import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { GlassView } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, type IconName } from './Icon';
import { liquidGlass } from './liquidGlass';
import { color, text } from './theme';

const GLASS = ['#fff', '#eee', '#f6f6f6', '#fff'] as const;
const ORANGE = ['#ff845b', '#ff480e', '#ff480e', '#ff6535'] as const;

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** primary: 화면의 주된 버튼, gray: 회색 버튼, text: 글자만 있는 버튼 */
  kind?: 'primary' | 'gray' | 'text';
  disabled?: boolean;
  busy?: boolean;
  danger?: boolean;
  height?: number;
}

export function Button({ label, onPress, kind = 'primary', disabled = false, busy = false, danger = false, height = 52 }: ButtonProps) {
  const blocked = disabled || busy;
  const primary = kind === 'primary';
  const labelColor = danger ? color.red : primary ? (disabled ? color.hint : '#FFF') : kind === 'text' ? color.body : color.black;
  const content = busy
    ? <ActivityIndicator color={primary ? '#FFF' : color.body} />
    : <Text style={[text.label, { color: labelColor, textAlign: 'center' }]}>{label}</Text>;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: blocked, busy }}
      disabled={blocked} onPress={onPress}
      style={({ pressed }) => [styles.button, { minHeight: height }, kind === 'gray' && styles.gray, pressed && styles.pressed]}
    >
      {primary ? (
        <LinearGradient
          colors={disabled ? GLASS : ORANGE} locations={[0, 0.12, 0.81, 1]}
          style={[styles.face, { minHeight: height }, disabled && styles.edge]}
        >
          {content}
        </LinearGradient>
      ) : <View style={[styles.face, { minHeight: height }]}>{content}</View>}
    </Pressable>
  );
}

interface RoundButtonProps {
  label: string;
  icon: IconName;
  onPress: () => void;
  badge?: number;
}

export function RoundButton({ label, icon, onPress, badge = 0 }: RoundButtonProps) {
  const image = <Icon name={icon} />;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} hitSlop={4} onPress={onPress}
      // 부모가 흐려지면 글래스 효과가 깨진다. 누름 표시는 isInteractive가 대신한다.
      style={({ pressed }) => [styles.round, !liquidGlass && [styles.roundShadow, pressed && styles.pressed]]}
    >
      {liquidGlass
        ? <GlassView isInteractive colorScheme="light" style={styles.roundFace}>{image}</GlassView>
        : <LinearGradient colors={GLASS} locations={[0, 0.23, 0.68, 1]} style={[styles.roundFace, styles.edge]}>{image}</LinearGradient>}
      {badge > 0 && <View style={styles.badge}><Text style={styles.count}>{badge > 99 ? '99+' : badge}</Text></View>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: '100%', borderRadius: 99, justifyContent: 'center' },
  gray: { backgroundColor: color.gray },
  pressed: { opacity: 0.68 },
  face: { borderRadius: 99, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  edge: { borderWidth: 0.5, borderColor: '#DDD' },
  round: { width: 48, height: 48 },
  roundShadow: { borderRadius: 99, boxShadow: '0 6px 14px rgba(0,0,0,0.03)' },
  roundFace: { flex: 1, borderRadius: 99, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute', top: -6, right: -6, height: 24, minWidth: 24, paddingHorizontal: 6, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center', backgroundColor: color.brand,
  },
  count: { fontFamily: 'Pretendard-SemiBold', fontSize: 14, lineHeight: 16, color: '#FFF' },
});
