import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { navigationRef } from '../auth/navigationRef';
import type { RouteName } from '../types/navigation';
import { tabHaptic } from '../utils/haptics';
import { Icon, type IconName } from './Icon';
import { GlassTabBar } from './GlassTabBar';
import { color } from './theme';

const TABS = [
  { route: 'Home', label: '홈', icon: 'home' },
  { route: 'Requests', label: '견적 요청', icon: 'list' },
  { route: 'Schedule', label: '일정', icon: 'calendar' },
  { route: 'Chats', label: '채팅', icon: 'chat' },
  { route: 'My', label: '마이', icon: 'person' },
] as const satisfies readonly { route: RouteName; label: string; icon: IconName }[];

const GLASS_TABS = TABS.map(({ label, icon }) => ({ title: label, icon: `tab-${icon}`, label }));

export type TabRoute = typeof TABS[number]['route'];
export const isTab = (route: RouteName): route is TabRoute => TABS.some(tab => tab.route === route);

/** 화면이 넘어가도 움직이지 않도록 내비게이터 위에 한 번만 그린다. */
export function TabBar({ route }: { route: RouteName }) {
  const { bottom } = useSafeAreaInsets();
  const shown = isTab(route);
  const last = useRef<RouteName>('Home');
  if (shown) last.current = route;

  const offset = useRef(new Animated.Value(shown ? 0 : 1)).current;
  useEffect(() => {
    Animated.timing(offset, { toValue: shown ? 0 : 1, duration: 250, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [offset, shown]);

  // 웹에서는 화면 밖에 두어도 Tab 키로 들어갈 수 있다.
  if (!shown && Platform.OS === 'web') return null;

  const select = (target: TabRoute) => {
    if (last.current === target) return;
    tabHaptic();
    navigationRef.navigate(target, undefined, { pop: true });
  };
  const items = TABS.map(({ route: target, label, icon }) => {
    const active = last.current === target;
    return (
      <Pressable
        key={target} accessibilityRole="tab" accessibilityLabel={label}
        accessibilityState={{ selected: active }} aria-selected={active}
        onPress={() => select(target)}
        style={[styles.item, active && styles.active]}
      >
        <Icon name={icon} size={28} color={active ? color.brand : color.black} />
        <Text style={[styles.label, active && { color: color.brand }]}>{label}</Text>
      </Pressable>
    );
  });
  const translateY = offset.interpolate({ inputRange: [0, 1], outputRange: [0, 160] });
  return (
    <Animated.View
      pointerEvents={shown ? 'box-none' : 'none'} accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      style={[styles.layer, { transform: [{ translateY }] }]}
    >
      <View pointerEvents="box-none" style={[styles.bar, { bottom: Math.max(bottom, 16) }]}>
        {GlassTabBar
          ? <GlassTabBar style={styles.glass} tint={color.brand} tabs={GLASS_TABS}
              selectedIndex={TABS.findIndex(tab => tab.route === last.current)}
              onSelectTab={({ nativeEvent }) => select(TABS[nativeEvent.index].route)} />
          : <BlurView tint="light" intensity={42} style={[styles.tabs, styles.blur]}>{items}</BlurView>}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  layer: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  bar: { position: 'absolute', width: '100%', maxWidth: 540, alignSelf: 'center', paddingHorizontal: 16 },
  glass: { height: 62 },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: 100 },
  blur: { backgroundColor: 'rgba(250,250,250,0.8)', borderWidth: 0.5, borderColor: '#D8D8D8', overflow: 'hidden', boxShadow: '0 8px 15px #00000008' },
  item: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 99 },
  active: { backgroundColor: 'rgba(0,0,0,0.075)' },
  label: { fontFamily: 'Pretendard-Medium', fontSize: 12, lineHeight: 14, letterSpacing: -0.12, color: color.black },
});
