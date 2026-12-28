import React, { type ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../types/navigation';
import { errorMessage, isOffline } from '../api/errors';
import { Button, RoundButton } from './Button';
import { NotificationBell } from './NotificationBell';
import { color, MAX_WIDTH, TAB_BAR_SPACE, text } from './theme';

export function useAppNavigation() {
  return useNavigation<NativeStackNavigationProp<RootStackParamList>>();
}

export function BackHeader({ title, right }: { title: string; right?: ReactNode }) {
  const navigation = useAppNavigation();
  const back = () => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('Home');
  return (
    <View style={styles.header}>
      <RoundButton label="뒤로 가기" icon="back" onPress={back} />
      <Text accessibilityRole="header" numberOfLines={1} style={[text.navTitle, styles.navTitle]}>{title}</Text>
      {right ?? <View style={styles.side} />}
    </View>
  );
}

export function TabHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      <Text accessibilityRole="header" numberOfLines={1} style={[text.pageTitle, styles.fill]}>{title}</Text>
      {right ?? <NotificationBell />}
    </View>
  );
}

interface ScreenProps {
  header: ReactNode;
  children: ReactNode;
  /** 스크롤과 상관없이 아래에 고정되는 버튼. */
  footer?: ReactNode;
  white?: boolean;
  /** 아래 탭이 보이는 화면. 마지막 내용이 탭에 가리지 않게 한다. */
  tab?: boolean;
  /** FlatList처럼 스스로 스크롤하는 내용을 넣을 때 false. */
  scroll?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function Screen({ header, children, footer, white, tab, scroll = true, onRefresh, refreshing = false }: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.page, white && styles.white]}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {header}
        {scroll ? (
          <ScrollView
            style={styles.fill} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.content, { paddingBottom: listBottom(insets.bottom, tab, !!footer) }]}
            refreshControl={onRefresh && <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={color.brand} />}
          >
            {children}
          </ScrollView>
        ) : <View style={styles.fill}>{children}</View>}
        {footer && <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>{footer}</View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function listBottom(inset: number, tab?: boolean, footer?: boolean) {
  if (tab) return TAB_BAR_SPACE + inset;
  return footer ? 16 : Math.max(inset, 16) + 16;
}

/** FlatList를 쓰는 화면이 Screen과 같은 여백을 쓰도록 하는 contentContainerStyle. */
export function useListContent(tab = false) {
  const insets = useSafeAreaInsets();
  return [styles.content, { flexGrow: 1, paddingBottom: listBottom(insets.bottom, tab) }];
}

export function Loading() {
  return <View style={styles.state}><ActivityIndicator accessibilityLabel="불러오는 중" color={color.brand} size="large" /></View>;
}

interface EmptyProps { title: string; description?: string; action?: { label: string; onPress: () => void } }

export function Empty({ title, description, action }: EmptyProps) {
  return (
    <View style={styles.state}>
      <Text style={[text.cardTitle, styles.center]}>{title}</Text>
      {description && <Text style={[text.body, styles.center, styles.muted]}>{description}</Text>}
      {action && <View style={styles.action}><Button kind="gray" height={48} label={action.label} onPress={action.onPress} /></View>}
    </View>
  );
}

export function LoadError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <Empty
      title={isOffline(error) ? '인터넷에 연결되지 않았어요' : '불러오지 못했어요'} description={errorMessage(error)}
      action={{ label: '다시 시도', onPress: retry }}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flex: 1, backgroundColor: color.page },
  white: { backgroundColor: '#FFF' },
  container: { flex: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  header: { height: 64, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  navTitle: { flex: 1, textAlign: 'center' },
  side: { width: 48 },
  content: { paddingHorizontal: 16, paddingTop: 8, gap: 16 },
  footer: { paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  state: { flex: 1, minHeight: 320, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 24 },
  center: { textAlign: 'center' },
  muted: { color: color.body },
  action: { width: 140, marginTop: 12 },
});
