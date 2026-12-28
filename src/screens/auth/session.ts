import { Platform } from 'react-native';
import { enterHome, resetToLogin } from '../../auth/navigationRef';
import { signOut } from '../../auth/signOut';
import { registerFCMToken, unregisterFCMToken } from '../../utils/fcm';

/** 푸시를 켜지 못해도 앱은 그대로 쓸 수 있으므로 기다리지 않는다. */
export function registerPush() {
  if (Platform.OS !== 'web') void registerFCMToken();
}

export function enterApp() {
  registerPush();
  enterHome();
}

export async function logOut() {
  await unregisterFCMToken();
  await signOut();
  resetToLogin();
}
