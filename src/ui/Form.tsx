import React, { type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { Icon } from './Icon';
import { color, text } from './theme';

interface InputProps extends Omit<TextInputProps, 'style' | 'onChange'> {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}

/** 제목은 화면에 따로 적고, label은 화면 낭독기가 읽는다. */
export function Input({ label, value, onChangeText, multiline, ...rest }: InputProps) {
  return (
    <View style={styles.input}>
      <TextInput
        accessibilityLabel={label} value={value} onChangeText={onChangeText} multiline={multiline}
        numberOfLines={Platform.OS === 'web' && multiline ? 1 : undefined}
        placeholderTextColor={color.hint} selectionColor={color.brand}
        style={[text.body, styles.field, multiline && styles.multiline]} {...rest}
      />
      {value !== '' && (
        <Pressable accessibilityRole="button" accessibilityLabel={`${label} 지우기`} hitSlop={10} onPress={() => onChangeText('')}
          style={styles.clear}>
          <Icon name="clear" />
        </Pressable>
      )}
    </View>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <View style={styles.group}><Text style={text.label}>{label}</Text>{children}</View>;
}

interface SelectProps { label: string; value: string; placeholder: string; onPress: () => void; icon?: ReactNode }

/** 누르면 시트를 여는 입력칸. */
export function Select({ label, value, placeholder, onPress, icon }: SelectProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${value || placeholder}`} onPress={onPress} style={styles.input}>
      <Text style={[text.body, styles.field, !value && { color: color.hint }]}>{value || placeholder}</Text>
      {icon ?? <Icon name="chevron-down" />}
    </Pressable>
  );
}

interface ChipsProps<T extends string> {
  options: { value: T; label: string }[];
  selected: T[];
  onPress: (value: T) => void;
  /** multiple: 여러 개 고르기, single: 하나 고르기, tabs: 화면 위쪽의 한 줄 탭 */
  kind?: 'multiple' | 'single' | 'tabs';
}

export function Chips<T extends string>({ options, selected, onPress, kind = 'multiple' }: ChipsProps<T>) {
  const chips = options.map(({ value, label }) => {
    const on = selected.includes(value);
    return (
      <Pressable
        key={value} onPress={() => onPress(value)}
        accessibilityRole={kind === 'multiple' ? 'checkbox' : kind === 'single' ? 'radio' : 'tab'}
        accessibilityState={kind === 'tabs' ? { selected: on } : { checked: on }}
        aria-selected={kind === 'tabs' ? on : undefined}
        style={[styles.chip, on && styles.chipOn]}
      >
        <Text style={[text.rowStrong, styles.chipText, on && styles.chipTextOn]}>{label}</Text>
      </Pressable>
    );
  });
  if (kind !== 'tabs') return <View style={styles.chips}>{chips}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabsContent}>
      {chips}
    </ScrollView>
  );
}

interface StepperProps { label: string; value: number; onChange: (value: number) => void; max: number }

export function Stepper({ label, value, onChange, max }: StepperProps) {
  const button = (icon: 'minus' | 'plus', next: number, action: string) => {
    const disabled = next < 0 || next > max;
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={`${label} ${action}`} accessibilityState={{ disabled }}
        disabled={disabled} hitSlop={6} onPress={() => onChange(next)} style={[styles.step, disabled && styles.stepOff]}>
        <Icon name={icon} />
      </Pressable>
    );
  };
  return (
    <View style={styles.stepper}>
      <Text style={[text.label, styles.fill]}>{label}</Text>
      {button('minus', value - 1, '줄이기')}
      <Text style={[text.label, styles.count]} accessibilityLabel={`${label} ${value}대`}>{value}</Text>
      {button('plus', value + 1, '늘리기')}
    </View>
  );
}

export function CheckBox({ checked }: { checked: boolean }) {
  return <View style={[styles.box, checked && styles.boxOn]}><Icon name="check" size={16} /></View>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  group: { gap: 12 },
  input: {
    minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12,
    borderWidth: 1, borderColor: color.line, borderRadius: 12, backgroundColor: color.card,
  },
  field: { flex: 1, paddingVertical: 11, paddingHorizontal: 0, outlineWidth: 0 },
  multiline: { maxHeight: 168, textAlignVertical: 'center' },
  clear: { width: 24, height: 24, borderRadius: 12, backgroundColor: color.gray },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: color.chipLine },
  chipOn: { backgroundColor: '#000', borderColor: '#000' },
  chipText: { color: color.strong },
  chipTextOn: { color: '#FFF', fontFamily: 'Pretendard-SemiBold' },
  tabs: { flexGrow: 0, marginHorizontal: -16 },
  tabsContent: { gap: 8, paddingHorizontal: 16 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  step: { width: 32, height: 32, borderRadius: 10, backgroundColor: color.page, alignItems: 'center', justifyContent: 'center' },
  stepOff: { opacity: 0.4 },
  count: { minWidth: 28, textAlign: 'center', color: color.strong },
  box: { width: 24, height: 24, borderRadius: 8, backgroundColor: '#DDD', alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: color.brand },
});
