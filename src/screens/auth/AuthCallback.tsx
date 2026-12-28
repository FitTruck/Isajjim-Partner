import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import * as WebBrowser from 'expo-web-browser';
import { getAgreeTerms, postAgreeTerms } from '../../api/terms';
import { readWebCallbackTokens } from '../../auth/webCallback';
import { useAuth } from '../../context/AuthContext';
import type { RootStackParamList } from '../../types/navigation';
import { Button } from '../../ui/Button';
import { LoadError, Loading, Screen } from '../../ui/Screen';
import { showAlert } from '../../utils/alert';
import { Terms } from './Terms';

type Props = NativeStackScreenProps<RootStackParamList, 'AuthCallback'>;

// iOS에서는 로그인 브라우저가 앱 화면을 덮고 있으므로 먼저 닫는다.
async function closeLoginBrowser() {
  if (Platform.OS !== 'ios') return;
  try {
    await WebBrowser.dismissBrowser();
  } catch {
    // 사용자가 이미 닫았으면 닫을 브라우저가 없다.
  }
}

export default function AuthCallback({ route, navigation }: Props) {
  const { login } = useAuth();
  const [tokens] = useState(() => Platform.OS === 'web' ? readWebCallbackTokens(window.location) : route.params);
  const access = tokens?.accessToken ?? '';
  const refresh = tokens?.refreshToken ?? '';
  const [status, setStatus] = useState<'checking' | 'terms' | 'error'>('checking');
  const [error, setError] = useState<unknown>();

  const backToLogin = () => navigation.reset({ index: 0, routes: [{ name: 'Login' }] });

  const finish = () => {
    if (!navigation.isFocused()) return;
    login(access, refresh);
    navigation.reset({ index: 0, routes: [{ name: 'Gate' }] });
  };

  const check = async () => {
    setStatus('checking');
    try {
      if (await getAgreeTerms(access)) finish();
      else setStatus('terms');
    } catch (reason) {
      setError(reason);
      setStatus('error');
    }
  };

  const agree = async () => {
    await postAgreeTerms(access);
    finish();
  };

  useEffect(() => {
    // 토큰이 주소창과 방문 기록에 남지 않게 한다.
    if (Platform.OS === 'web') window.history.replaceState(window.history.state, '', window.location.pathname);
    const start = async () => {
      await closeLoginBrowser();
      if (access && refresh) return check();
      backToLogin();
      showAlert('로그인하지 못했어요', '다시 시도해 주세요');
    };
    void start();
  }, []);

  if (status === 'terms') return <Terms onAgree={agree} onCancel={backToLogin} />;
  if (status === 'checking') return <Screen white header={null}><Loading /></Screen>;
  return (
    <Screen white header={null} footer={<Button kind="text" label="로그인으로 돌아가기" onPress={backToLogin} />}>
      <LoadError error={error} retry={check} />
    </Screen>
  );
}
