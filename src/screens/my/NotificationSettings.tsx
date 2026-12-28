import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAction } from '../../hooks/useAction';
import { Card, Divider, Notice } from '../../ui/Card';
import { BackHeader, Screen } from '../../ui/Screen';
import { color, text } from '../../ui/theme';
import { showAlert } from '../../utils/alert';
import { registerFCMToken, unregisterFCMToken } from '../../utils/fcm';
import { getPreferences, savePreferences, type NotificationPreferences } from '../../utils/notificationPreferences';

type Key = keyof NotificationPreferences;

const KINDS: { key: Key; label: string; description: string }[] = [
  { key: 'quote', label: '견적', description: '새 요청, 예약, 취소와 이사 완료' },
  { key: 'chat', label: '채팅', description: '고객이 보낸 메시지' },
  { key: 'settlement', label: '정산', description: '고객의 결제와 정산 입금' },
];

// 앱이 꺼져 있거나 뒤에 있으면 OS가 알림을 바로 띄워 종류별 설정을 거치지 않는다.
const NOTICE = Platform.OS === 'web'
  ? ['설정은 이 브라우저에 저장돼요', '푸시 알림은 모바일 앱에서 받을 수 있어요']
  : ['종류별 설정은 앱을 보고 있을 때만 적용돼요', '앱을 닫았을 때 오는 알림까지 끄려면 전체 알림을 꺼 주세요'];

export default function NotificationSettings() {
  const [preferences, setPreferences] = useState<NotificationPreferences>();
  const { busy, run } = useAction();

  useEffect(() => {
    let active = true;
    void getPreferences().then(saved => { if (active) setPreferences(saved); });
    return () => { active = false; };
  }, []);

  const toggle = (key: Key) => run(async () => {
    if (!preferences) return;
    const next = { ...preferences, [key]: !preferences[key] };
    // registerFCMToken이 저장된 설정을 읽으므로 먼저 저장한다.
    await savePreferences(next);
    setPreferences(next);
    if (key !== 'enabled' || Platform.OS === 'web') return;
    if (await (next.enabled ? registerFCMToken() : unregisterFCMToken())) return;
    await savePreferences(preferences);
    setPreferences(preferences);
    showAlert('알림 설정을 바꾸지 못했어요', '기기의 알림 권한과 인터넷 연결을 확인해 주세요');
  }, () => { showAlert('알림 설정을 저장하지 못했어요', '잠시 후 다시 시도해 주세요'); return true; });

  const toggleFor = (key: Key, label: string) => (
    <Toggle label={label} on={!!preferences?.enabled && preferences[key]} onPress={() => toggle(key)}
      disabled={!preferences || busy || (key !== 'enabled' && !preferences.enabled)} />
  );

  return (
    <Screen header={<BackHeader title="알림 설정" />}>
      <Card><SettingRow label="전체 알림">{toggleFor('enabled', '전체 알림')}</SettingRow></Card>
      <Card>
        {KINDS.map(({ key, label, description }, index) => (
          <React.Fragment key={key}>
            {index > 0 && <Divider />}
            <SettingRow label={label} description={description}>{toggleFor(key, `${label} 알림`)}</SettingRow>
          </React.Fragment>
        ))}
      </Card>
      <Notice lines={NOTICE} />
    </Screen>
  );
}

function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text style={text.label}>{label}</Text>
        {description && <Text style={[text.caption, styles.muted]}>{description}</Text>}
      </View>
      {children}
    </View>
  );
}

function Toggle({ label, on, disabled, onPress }: { label: string; on: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on, disabled }} aria-checked={on}
      disabled={disabled} hitSlop={8} onPress={onPress} style={[styles.track, on && styles.trackOn]}>
      <View style={styles.thumb} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
  texts: { flex: 1, gap: 2 },
  muted: { color: color.body },
  track: { width: 64, height: 28, padding: 2, borderRadius: 99, alignItems: 'flex-start', backgroundColor: '#DDD' },
  trackOn: { alignItems: 'flex-end', backgroundColor: color.brand },
  thumb: { width: 38, height: 24, borderRadius: 99, backgroundColor: '#FFF' },
});
