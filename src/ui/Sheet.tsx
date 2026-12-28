import React, { type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './Button';
import { color, text } from './theme';

interface SheetProps { onClose: () => void; busy?: boolean; children: ReactNode }

export function Sheet({ onClose, busy, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="fade" statusBarTranslucent onRequestClose={busy ? undefined : onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable accessibilityRole="button" accessibilityLabel="닫기" disabled={busy} style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.shadow, { marginBottom: Math.max(insets.bottom - 24, 10) }]}>
          <BlurView tint="light" intensity={50} style={styles.sheet}>{children}</BlurView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface ConfirmProps {
  title: string;
  lines?: string[];
  confirm?: string;
  /** 넘기지 않으면 확인 버튼만 보인다. */
  cancel?: string;
  busy?: boolean;
  disabled?: boolean;
  onConfirm?: () => void;
  onClose: () => void;
  children?: ReactNode;
}

export function ConfirmSheet({ title, lines, confirm = '확인', cancel, busy, disabled, onConfirm, onClose, children }: ConfirmProps) {
  return (
    <Sheet onClose={onClose} busy={busy}>
      <View style={styles.content}>
        <View style={styles.texts}>
          <Text accessibilityRole="header" style={[text.sheetTitle, styles.center]}>{title}</Text>
          {lines && <Text style={[text.body, styles.center, styles.muted]}>{lines.join('\n')}</Text>}
        </View>
        {children && <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">{children}</ScrollView>}
        <View style={styles.actions}>
          <Button label={confirm} busy={busy} disabled={disabled} onPress={onConfirm ?? onClose} />
          {cancel && <Button kind="text" label={cancel} disabled={busy} onPress={onClose} />}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 10, backgroundColor: 'rgba(0,0,0,0.2)' },
  shadow: { width: '100%', maxWidth: 460, maxHeight: '88%', borderRadius: 40, backgroundColor: 'rgba(250,250,250,0.64)', boxShadow: '0 8px 48px rgba(0,0,0,0.20)' },
  sheet: { flexShrink: 1, borderRadius: 40, overflow: 'hidden', backgroundColor: 'rgba(250,250,250,0.86)' },
  content: { flexShrink: 1, padding: 16, paddingTop: 32, gap: 20 },
  texts: { gap: 8 },
  body: { flexGrow: 0, flexShrink: 1 },
  center: { textAlign: 'center' },
  muted: { color: color.body },
  actions: { gap: 8 },
});
