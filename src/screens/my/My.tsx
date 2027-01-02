import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import app from '../../../app.json';
import { errorMessage } from '../../api/errors';
import { useAction } from '../../hooks/useAction';
import { useLoad, type Loaded } from '../../hooks/useLoad';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { Screen, TabHeader, useAppNavigation } from '../../ui/Screen';
import { color, text } from '../../ui/theme';
import { openDocument, PRIVACY_URL, TERMS_URL } from '../auth/documents';
import { lastProvider } from '../auth/providers';
import { logOut } from '../auth/session';
import { getCompany, type CompanyProfile } from './companyProfile';
import { Menu } from './Menu';

export default function My() {
  const navigation = useAppNavigation();
  const company = useLoad(getCompany);
  const { busy, run } = useAction();
  return (
    <Screen tab header={<TabHeader title="마이페이지" />} onRefresh={company.refresh} refreshing={company.refreshing}>
      <View style={styles.sections}>
        <ProfileCard company={company} />
        <Menu title="업체 관리" items={[
          { icon: 'prohibited', title: '임시 휴무일', description: '견적 요청을 받지 않을 날을 골라요', onPress: () => navigation.navigate('ClosedDates') },
          { icon: 'bell-small', title: '알림 설정', description: '견적 요청, 채팅, 정산 알림을 관리해요', onPress: () => navigation.navigate('NotificationSettings') },
          { icon: 'receipt', title: '정산 내역', description: '입금 예정 금액과 지난 정산을 확인해요', onPress: () => navigation.navigate('Settlements') },
          { icon: 'receipt', title: '정산 계좌', description: '입금받을 계좌를 등록하고 바꿔요', onPress: () => navigation.navigate('SettlementAccount') },
        ]} />
        <Menu title="고객 지원" items={[
          { icon: 'megaphone', title: '공지사항', description: '서비스 업데이트와 주요 소식을 확인해요', onPress: () => navigation.navigate('Info', { page: 'notice' }) },
          { icon: 'question', title: '자주 묻는 질문', description: '견적 요청과 이사 이용 방법을 알아보세요', onPress: () => navigation.navigate('Info', { page: 'faq' }) },
          { icon: 'mail', title: '문의하기', description: '서비스 이용 중 궁금한 점을 문의해 주세요', onPress: () => navigation.navigate('Info', { page: 'contact' }) },
        ]} />
        <Menu items={[
          { title: '이용약관', onPress: () => openDocument(TERMS_URL) },
          { title: '개인정보처리방침', onPress: () => openDocument(PRIVACY_URL) },
          { title: '오픈소스 라이선스', onPress: () => navigation.navigate('Info', { page: 'licenses' }) },
          { title: '버전 정보', value: app.expo.version },
          { title: '회원 탈퇴', onPress: () => navigation.navigate('Withdrawal') },
        ]} />
        <Button kind="gray" danger label="로그아웃" busy={busy} onPress={() => run(logOut)} />
      </View>
    </Screen>
  );
}

function ProfileCard({ company: { data, error, reload } }: { company: Loaded<CompanyProfile> }) {
  const navigation = useAppNavigation();
  const failed = !data && !!error;
  const name = data?.profile.companyName ?? (failed ? '업체 정보를 불러오지 못했어요' : '불러오는 중이에요');
  const description = failed ? `${errorMessage(error)}. 눌러서 다시 불러와요` : '업체 정보 보기';
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityRole="button" onPress={() => { if (failed) void reload(); else navigation.navigate('Company'); }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <Avatar uri={data?.photo} size={56} />
        <View style={styles.name}>
          <Text numberOfLines={1} style={text.itemTitle}>{name}</Text>
          <Text style={[text.caption, styles.muted]}>{description}</Text>
        </View>
        {!failed && <Icon name="chevron-right" color={color.faint} />}
      </Pressable>
      <ConnectedAccount />
    </View>
  );
}

function ConnectedAccount() {
  const provider = lastProvider();
  if (!provider) return null;
  const { name, background, logo, width, height } = provider;
  return (
    <>
      <View style={styles.line} />
      <View style={styles.row}>
        <View style={[styles.provider, { backgroundColor: background }]}>
          <Image source={logo} style={{ width: width * LOGO_SCALE, height: height * LOGO_SCALE }} />
        </View>
        <Text style={[text.rowStrong, styles.name]}>{name} 계정</Text>
        <Text style={[text.row, styles.muted]}>연결됨</Text>
      </View>
    </>
  );
}

const LOGO_SCALE = 2 / 3;

const styles = StyleSheet.create({
  sections: { gap: 24 },
  card: { borderRadius: 20, backgroundColor: color.card, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12 },
  pressed: { backgroundColor: color.page },
  name: { flex: 1 },
  line: { height: 1, marginHorizontal: 12, backgroundColor: color.line },
  provider: { width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  muted: { color: color.body },
});
