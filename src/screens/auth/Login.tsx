import React, { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { SafeAreaView } from 'react-native-safe-area-context';
import { loginWithAppleApp } from '../../auth/appleApp';
import { loginWithKakaoApp } from '../../auth/kakaoApp';
import { setLastProvider } from '../../auth/tokenStorage';
import { useAuth } from '../../context/AuthContext';
import { BrandMark, Wordmark } from '../../ui/Brand';
import { useAppNavigation } from '../../ui/Screen';
import { color, text } from '../../ui/theme';
import { BACKEND_DOMAIN } from '../../utils/Server';
import { lastProvider, PROVIDERS, type Provider } from './providers';

// Apple 로그인은 아이폰 앱에서만 쓴다.
const SHOWN_PROVIDERS = PROVIDERS.filter(({ id }) => id !== 'apple' || Platform.OS === 'ios');
const APP_CALLBACK = 'isajjim-partner://oauth2/callback';

async function openOAuth(provider: Provider['id']) {
  const redirect = Platform.OS === 'web' ? `${window.location.origin}/oauth2/callback` : APP_CALLBACK;
  const url = `${BACKEND_DOMAIN}/oauth2/authorization/${provider}?redirect_uri=${encodeURIComponent(redirect)}`;
  if (Platform.OS === 'web') window.location.assign(url);
  else await WebBrowser.openBrowserAsync(url);
}

export default function Login() {
  const navigation = useAppNavigation();
  const { isAuthenticated } = useAuth();
  const [message, setMessage] = useState('');
  const [recent] = useState(lastProvider);

  useEffect(() => {
    if (isAuthenticated && navigation.isFocused()) navigation.replace('Gate');
  }, [isAuthenticated, navigation]);

  const start = async ({ id }: Provider) => {
    setMessage('');
    setLastProvider(id);
    if (id === 'apple' || (id === 'kakao' && Platform.OS !== 'web')) {
      const result = id === 'apple' ? await loginWithAppleApp() : await loginWithKakaoApp();
      if (result === 'canceled' || !navigation.isFocused()) return;
      if (result !== 'unavailable') return navigation.navigate('AuthCallback', { appLogin: result });
      // Apple은 인터넷 창으로 넘길 방법이 없다.
      if (id === 'apple') return setMessage('Apple로 로그인하지 못했어요. 다시 시도해 주세요.');
    }
    try {
      await openOAuth(id);
    } catch {
      setMessage('로그인 화면을 열 수 없어요. 다시 시도해 주세요.');
    }
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <BrandMark size="large" />
          <View style={styles.wordmark}><Wordmark large /></View>
          <Text style={[text.body, styles.muted]}>이사업체를 위한 이사찜 파트너스</Text>
        </View>
        {message !== '' && <Text accessibilityLiveRegion="polite" style={[text.rowStrong, styles.muted, styles.message]}>{message}</Text>}
        <View style={styles.buttons}>
          {SHOWN_PROVIDERS.map(provider => (
            <LoginButton key={provider.id} provider={provider} recent={provider === recent} onPress={() => start(provider)} />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function LoginButton({ provider, recent, onPress }: { provider: Provider; recent: boolean; onPress: () => void }) {
  const { id, name, background, foreground, logo, width, height } = provider;
  const label = `${name}로 시작하기`;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={recent ? `${label}, 최근에 로그인 했어요` : label} onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: background }, pressed && styles.pressed]}
    >
      <View style={styles.logo}><Image source={logo} style={{ width, height }} /></View>
      <Text style={[text.itemTitle, { color: foreground }]}>{label}</Text>
      {recent && (
        <View pointerEvents="none" style={styles.recent}>
          <View style={styles.bubble}><Text style={[text.badge, styles.bubbleText]}>최근에 로그인 했어요</Text></View>
          <Image source={require('../../../assets/brand/callout-tail.svg')} style={styles.tail} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.card },
  content: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 16 },
  hero: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 16 },
  wordmark: { height: 48, justifyContent: 'center' },
  muted: { color: color.body },
  // 최근 로그인 말풍선이 첫 버튼 위로 30만큼 올라온다.
  message: { textAlign: 'center', marginBottom: 32 },
  buttons: { width: '100%', maxWidth: 480, gap: 16, paddingVertical: 8 },
  button: { minHeight: 52, borderRadius: 99, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 42 },
  pressed: { opacity: 0.8 },
  logo: { position: 'absolute', left: 14, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  recent: { position: 'absolute', top: -30, left: 0 },
  bubble: { backgroundColor: '#FF480ECC', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, boxShadow: '0 4px 8px #00000029' },
  bubbleText: { color: '#FFF' },
  tail: { width: 52, height: 12 },
});
