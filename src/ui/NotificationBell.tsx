import React, { useCallback, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { getUnreadCount } from '../api/notificationApi';
import { RoundButton } from './Button';

export function NotificationBell() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [unread, setUnread] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    // 개수를 못 받아도 종은 눌러야 하므로 이전 개수를 그대로 둔다.
    getUnreadCount().then(count => { if (active) setUnread(count); }).catch(() => {});
    return () => { active = false; };
  }, []));
  return <RoundButton label={`알림, 안 읽은 알림 ${unread}개`} icon="bell" badge={unread} onPress={() => navigation.navigate('Notifications')} />;
}
