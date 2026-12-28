import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { showAlert } from '../../utils/alert';

export const TERMS_URL = 'https://www.notion.so/35842810fb17802896e5cb20c8596218';
export const PRIVACY_URL = 'https://www.notion.so/35842810fb1780239b8cf7769880d809';

export function openDocument(url: string) {
  if (Platform.OS === 'web') window.open(url, '_blank', 'noopener,noreferrer');
  else WebBrowser.openBrowserAsync(url).catch(() => showAlert('문서를 열 수 없어요', '다시 시도해 주세요'));
}
