import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { applicationRows } from '../../domain/partner';
import type { ApprovalStatus, PartnerProfile } from '../../types/partner';
import { PartnerBrand } from '../../ui/Brand';
import { Button, RoundButton } from '../../ui/Button';
import { Card, Rows } from '../../ui/Card';
import { Icon } from '../../ui/Icon';
import { Screen } from '../../ui/Screen';
import { ConfirmSheet } from '../../ui/Sheet';
import { color, text } from '../../ui/theme';
import { Heading } from './Heading';

const HEADINGS: Record<ApprovalStatus, { title: string; description: string }> = {
  PENDING: { title: '신청 내용을\n확인하고 있어요', description: '승인되면 알림으로 알려드려요' },
  APPROVED: { title: '승인 완료!\n파트너가 됐어요', description: '이제 고객의 견적 요청을 받을 수 있어요' },
  REJECTED: { title: '신청이\n반려됐어요', description: '내용을 고쳐서 다시 신청할 수 있어요' },
};

interface Props {
  profile: PartnerProfile;
  onStart: () => void;
  onEdit: () => void;
  onCancel: () => void;
  onLogOut: () => void;
  onRefresh: () => void;
  refreshing: boolean;
  busy: boolean;
}

export function StatusView({ profile, onStart, onEdit, onCancel, onLogOut, busy, onRefresh, refreshing }: Props) {
  const [canceling, setCanceling] = useState(false);
  const status = profile.approvalStatus;
  const rejected = status === 'REJECTED';
  const footer = status === 'APPROVED' ? <Button label="시작하기" onPress={onStart} /> : (
    <>
      <Button kind={rejected ? 'primary' : 'gray'} label={rejected ? '고쳐서 다시 신청하기' : '신청 내용 수정하기'} disabled={busy} onPress={onEdit} />
      <Button kind="text" label="신청 취소하기" disabled={busy} onPress={() => setCanceling(true)} />
      <Button kind="text" label="로그아웃" disabled={busy} onPress={onLogOut} />
    </>
  );
  const header = Platform.OS === 'web' && status === 'PENDING' ? (
    <View style={styles.header}>
      <PartnerBrand />
      <RoundButton label="심사 상태 새로고침" icon="retry" onPress={onRefresh} />
    </View>
  ) : <PartnerBrand />;
  return (
    <Screen white header={header} footer={footer} onRefresh={onRefresh} refreshing={refreshing}>
      {!rejected && <StatusIcon approved={status === 'APPROVED'} />}
      <Heading {...HEADINGS[status]} center={!rejected} />
      {rejected && (
        <View style={styles.reason}>
          <Text style={text.itemTitle}>반려된 이유</Text>
          <Text style={[text.row, styles.muted]}>{profile.rejectionReason ?? '-'}</Text>
        </View>
      )}
      <Card outlined title={status === 'APPROVED' ? '업체 정보' : '신청 내용'}><Rows rows={applicationRows(profile)} /></Card>
      {canceling && status !== 'APPROVED' && (
        <ConfirmSheet title="신청을 취소할까요?" lines={['입력한 신청 내용이 모두 지워져요']} confirm="신청 취소하기" cancel="닫기"
          busy={busy} onConfirm={onCancel} onClose={() => setCanceling(false)} />
      )}
    </Screen>
  );
}

function StatusIcon({ approved }: { approved: boolean }) {
  return (
    <View style={[styles.icon, approved && styles.approved]}>
      <Icon name={approved ? 'check-large' : 'clock'} size={48} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingRight: 16 },
  icon: {
    width: 80, height: 80, marginTop: 8, borderRadius: 40, alignSelf: 'center', alignItems: 'center', justifyContent: 'center',
    backgroundColor: color.gray,
  },
  approved: { backgroundColor: color.brand },
  reason: { gap: 4, padding: 16, borderRadius: 20, backgroundColor: color.page },
  muted: { color: color.body },
});
