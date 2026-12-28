import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from '../types/navigation';

export type Destination =
  | { name: 'QuoteDetail'; params: { quoteRequestId: number } }
  | { name: 'ChatRoom'; params: { roomId: number } }
  | { name: 'Settlements' }
  | { name: 'Notifications' };

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

const BEFORE_HOME = ['Gate', 'Login', 'AuthCallback', 'Application'];
let pending: Destination | null = null;

/** 알림을 눌러 연 화면으로 간다. 아직 홈에 들어가기 전이면 enterHome이 이어서 연다. */
export function openDestination(destination: Destination) {
  const current = navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name : undefined;
  if (current && !BEFORE_HOME.includes(current)) navigationRef.dispatch({ type: 'NAVIGATE', payload: destination });
  else pending = destination;
}

export function enterHome() {
  const destination = pending;
  pending = null;
  navigationRef.reset(destination
    ? { index: 1, routes: [{ name: 'Home' }, destination] }
    : { index: 0, routes: [{ name: 'Home' }] });
}

export function resetToLogin() {
  pending = null;
  if (navigationRef.isReady()) navigationRef.reset({ index: 0, routes: [{ name: 'Login' }] });
}
