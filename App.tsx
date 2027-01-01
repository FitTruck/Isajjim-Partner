import './src/utils/defaultFont';
import React, { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { getStateFromPath, NavigationContainer, type LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { navigationRef } from './src/auth/navigationRef';
import { stripWebCallbackQuery } from './src/auth/webCallback';
import { AuthProvider } from './src/context/AuthContext';
import type { RootStackParamList } from './src/types/navigation';
import { TabBar } from './src/ui/TabBar';
import { setupNotificationTapHandler } from './src/utils/fcm';
import Gate from './src/screens/auth/Gate';
import Login from './src/screens/auth/Login';
import AuthCallback from './src/screens/auth/AuthCallback';
import Application from './src/screens/application/Application';
import Home from './src/screens/Home';
import Requests from './src/screens/quote/Requests';
import QuoteDetail from './src/screens/quote/QuoteDetail';
import QuoteWrite from './src/screens/quote/QuoteWrite';
import QuoteSent from './src/screens/quote/QuoteSent';
import Belongings from './src/screens/quote/Belongings';
import PriceChange from './src/screens/quote/PriceChange';
import CancelReservation from './src/screens/quote/CancelReservation';
import Schedule from './src/screens/Schedule';
import Chats from './src/screens/chat/Chats';
import ChatRoom from './src/screens/chat/ChatRoom';
import ChatReport from './src/screens/chat/ChatReport';
import Notifications from './src/screens/Notifications';
import My from './src/screens/my/My';
import Company from './src/screens/my/Company';
import ClosedDates from './src/screens/my/ClosedDates';
import ServiceInfo from './src/screens/my/ServiceInfo';
import Settlements from './src/screens/my/Settlements';
import SettlementDetail from './src/screens/my/SettlementDetail';
import SettlementAccount from './src/screens/my/SettlementAccount';
import NotificationSettings from './src/screens/my/NotificationSettings';
import Withdrawal from './src/screens/my/Withdrawal';
import Info from './src/screens/my/Info';

const FONTS = {
  'Pretendard-Regular': require('./assets/fonts/Pretendard-Regular.otf'),
  'Pretendard-Medium': require('./assets/fonts/Pretendard-Medium.otf'),
  'Pretendard-SemiBold': require('./assets/fonts/Pretendard-SemiBold.otf'),
  'Pretendard-Bold': require('./assets/fonts/Pretendard-Bold.otf'),
};

// 로그인이 끝나면 이 주소로 돌아온다. 다른 화면은 앱 안에서만 연다.
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['isajjim-partner://', 'http://localhost:8081'],
  config: { screens: { Gate: '', AuthCallback: 'oauth2/callback' } },
  getStateFromPath: (path, options) => getStateFromPath(Platform.OS === 'web' ? stripWebCallbackQuery(path) : path, options),
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// 메뉴를 바꿀 때 기본 0.5초는 답답하고 효과가 없으면 툭 끊겨 보여서 짧게 겹친다.
const tabScreen = { animation: 'fade', animationDuration: 140 } as const;

export default function App() {
  const [fontsLoaded, fontError] = useFonts(FONTS);
  useEffect(() => Platform.OS === 'web' ? undefined : setupNotificationTapHandler(), []);
  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <StatusBar style="dark" />
        <AuthProvider>
          <NavigationContainer ref={navigationRef} linking={linking} documentTitle={{ formatter: () => '이사찜 파트너스' }}>
            <Stack.Navigator
              initialRouteName="Gate"
              screenOptions={{ headerShown: false }}
              layout={({ children, state }) => (
                <View style={styles.clip}>
                  {children}
                  <TabBar route={state.routes[state.index].name} />
                </View>
              )}
            >
              <Stack.Screen name="Gate" component={Gate} />
              <Stack.Screen name="Login" component={Login} />
              <Stack.Screen name="AuthCallback" component={AuthCallback} />
              <Stack.Screen name="Application" component={Application} />
              <Stack.Group screenOptions={tabScreen}>
                <Stack.Screen name="Home" component={Home} />
                <Stack.Screen name="Requests" component={Requests} />
                <Stack.Screen name="Schedule" component={Schedule} />
                <Stack.Screen name="Chats" component={Chats} />
                <Stack.Screen name="My" component={My} />
              </Stack.Group>
              <Stack.Screen name="QuoteDetail" component={QuoteDetail} getId={({ params }) => String(params.quoteRequestId)} />
              <Stack.Screen name="QuoteWrite" component={QuoteWrite} />
              <Stack.Screen name="QuoteSent" component={QuoteSent} options={{ gestureEnabled: false }} />
              <Stack.Screen name="Belongings" component={Belongings} />
              <Stack.Screen name="PriceChange" component={PriceChange} />
              <Stack.Screen name="CancelReservation" component={CancelReservation} />
              <Stack.Screen name="ChatRoom" component={ChatRoom} />
              <Stack.Screen name="ChatReport" component={ChatReport} />
              <Stack.Screen name="Notifications" component={Notifications} />
              <Stack.Screen name="Company" component={Company} />
              <Stack.Screen name="ServiceInfo" component={ServiceInfo} />
              <Stack.Screen name="ClosedDates" component={ClosedDates} />
              <Stack.Screen name="Settlements" component={Settlements} />
              <Stack.Screen name="SettlementDetail" component={SettlementDetail} />
              <Stack.Screen name="SettlementAccount" component={SettlementAccount} />
              <Stack.Screen name="NotificationSettings" component={NotificationSettings} />
              <Stack.Screen name="Withdrawal" component={Withdrawal} />
              <Stack.Screen name="Info" component={Info} />
            </Stack.Navigator>
          </NavigationContainer>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 }, clip: { flex: 1, overflow: 'hidden' } });
