import React from 'react';
import { Text } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { dependencies } from '../../../package.json';
import type { RootStackParamList } from '../../types/navigation';
import { Card } from '../../ui/Card';
import { BackHeader, Empty, Screen } from '../../ui/Screen';
import { text } from '../../ui/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Info'>;

const TITLES: Record<Props['route']['params']['page'], string> = {
  notice: '공지사항', faq: '자주 묻는 질문', contact: '문의하기', licenses: '오픈소스 라이선스',
};

const FAQ = [
  {
    question: '견적은 어떻게 보내나요?',
    answer: '‘견적 요청’ 탭의 ‘새 요청’에서 이사 정보를 확인하고 ‘견적 작성하기’를 눌러 주세요. 이사 총금액을 입력한 뒤 ‘견적 보내기’를 누르면 돼요.',
  },
  {
    question: '견적은 언제까지 보낼 수 있나요?',
    answer: '고객이 요청한 뒤 24시간 안에 보내야 해요. 그 전에 이사 당일 0시가 되거나 고객이 견적을 5개 받으면 더 보낼 수 없어요.',
  },
  {
    question: '고객에게 먼저 연락할 수 있나요?',
    answer: '견적을 보낸 뒤에 먼저 연락할 수 있어요. ‘견적 요청’ 탭에서 ‘보낸 견적’을 열고 해당 견적의 ‘고객과 채팅하기’를 눌러 주세요.',
  },
  {
    question: '예약 후 금액을 바꿀 수 있나요?',
    answer: '‘일정’ 탭에서 예약한 이사를 열고 ‘금액 변경 요청하기’를 눌러 새 총금액과 이유를 보내 주세요. 고객이 동의하면 금액이 바뀌어요.',
  },
  {
    question: '이사가 끝나면 어떻게 정산받나요?',
    answer: '이사 상세 화면에서 ‘이사 완료 요청하기’를 눌러 주세요. 고객이 이사 완료를 확인하면 ‘마이’ 탭의 ‘정산 내역’에서 입금 예정 금액을 볼 수 있어요. 앱에서 결제한 이사는 고객이 3일 동안 답하지 않으면 자동으로 완료돼요.',
  },
];

const LICENSES: Record<keyof typeof dependencies, string> = {
  '@expo/metro-runtime': 'MIT',
  '@react-native-async-storage/async-storage': 'MIT',
  '@react-native-masked-view/masked-view': 'MIT',
  '@react-native-seoul/kakao-login': 'MIT',
  '@react-navigation/native': 'MIT',
  '@react-navigation/native-stack': 'MIT',
  '@stomp/stompjs': 'Apache-2.0',
  axios: 'MIT',
  expo: 'MIT',
  'expo-apple-authentication': 'MIT',
  'expo-asset': 'MIT',
  'expo-blur': 'MIT',
  'expo-build-properties': 'MIT',
  'expo-font': 'MIT',
  'expo-glass-effect': 'MIT',
  'expo-haptics': 'MIT',
  'expo-image': 'MIT',
  'expo-image-picker': 'MIT',
  'expo-linear-gradient': 'MIT',
  'expo-notifications': 'MIT',
  'expo-secure-store': 'MIT',
  'expo-status-bar': 'MIT',
  'expo-web-browser': 'MIT',
  react: 'MIT',
  'react-dom': 'MIT',
  'react-native': 'MIT',
  'react-native-gesture-handler': 'MIT',
  'react-native-reanimated': 'MIT',
  'react-native-safe-area-context': 'MIT',
  'react-native-screens': 'MIT',
  'react-native-svg': 'MIT',
  'react-native-web': 'MIT',
  'react-native-worklets': 'MIT',
  'text-encoding': '(Unlicense OR Apache-2.0)',
};

export default function Info({ route: { params: { page } }, navigation }: Props) {
  return (
    <Screen header={<BackHeader title={TITLES[page]} />}>
      {page === 'notice' && <Empty title="현재 등록된 공지사항이 없어요" />}
      {page === 'faq' && FAQ.map(({ question, answer }) => (
        <Card key={question} title={question}><Text style={text.body}>{answer}</Text></Card>
      ))}
      {page === 'contact' && (
        <Empty
          title="이사 일정과 견적이 궁금하신가요?"
          description="고객과 채팅으로 확인해 보세요. 처음 대화하려면 보낸 견적에서 ‘고객과 채팅하기’를 눌러 주세요."
          action={{ label: '채팅 열기', onPress: () => navigation.navigate('Chats', undefined, { pop: true }) }}
        />
      )}
      {page === 'licenses' && (
        <Card>
          {Object.entries(LICENSES).map(([name, license]) => (
            <Text key={name} style={text.row}>{name} · {license}</Text>
          ))}
        </Card>
      )}
    </Screen>
  );
}
