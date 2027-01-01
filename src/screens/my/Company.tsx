import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { closedDateSummary, EMPTY_SERVICE_INFO, serviceRows, upcomingClosedDates } from '../../domain/partner';
import { useLoad } from '../../hooks/useLoad';
import { Avatar } from '../../ui/Avatar';
import { Button } from '../../ui/Button';
import { Card, Rows } from '../../ui/Card';
import { BackHeader, LoadError, Loading, Screen, useAppNavigation } from '../../ui/Screen';
import { color, text } from '../../ui/theme';
import { getCompany } from './companyProfile';
import { MovingScalesSheet } from './MovingScalesSheet';

const header = <BackHeader title="업체 정보" />;

export default function Company() {
  const navigation = useAppNavigation();
  const [version, setVersion] = useState(0);
  const [editingScales, setEditingScales] = useState(false);
  const { data, error, refreshing, refresh, reload } = useLoad(getCompany, version);
  if (!data) return <Screen header={header}>{error ? <LoadError error={error} retry={reload} /> : <Loading />}</Screen>;

  const { profile, photo } = data;
  const closedDates = upcomingClosedDates(profile.serviceInfo ?? EMPTY_SERVICE_INFO);
  return (
    <Screen header={header} onRefresh={refresh} refreshing={refreshing}>
      <Card>
        <View style={styles.company}>
          <Avatar square uri={photo} size={64} />
          <Text style={[text.label, styles.name]}>{profile.companyName}</Text>
        </View>
        {profile.introduction && <Text style={[text.row, styles.muted]}>{profile.introduction}</Text>}
      </Card>
      <Card title="기본 정보">
        <Rows rows={[
          { label: '대표자명', value: profile.representativeName },
          { label: '사업자등록번호', value: profile.businessRegistrationNumber },
          { label: '사업장 주소', value: profile.businessAddress },
          { label: '연락처', value: profile.contactPhone },
        ]} />
      </Card>
      <Card>
        <View style={styles.heading}>
          <Text style={text.cardTitle}>이사 정보</Text>
          <Pressable accessibilityRole="button" hitSlop={10} onPress={() => setEditingScales(true)}>
            <Text style={[text.rowStrong, styles.edit]}>이사 규모 수정</Text>
          </Pressable>
        </View>
        <Rows rows={[...serviceRows(profile), { label: '임시 휴무일', value: closedDateSummary(closedDates) || '-' }]} />
        <Button kind="gray" height={48} label="지역·트럭·쉬는 요일 수정하기" onPress={() => navigation.navigate('ServiceInfo')} />
        <Button kind="gray" height={48} label="임시 휴무일 정하기" onPress={() => navigation.navigate('ClosedDates')} />
      </Card>
      {editingScales && (
        <MovingScalesSheet key={profile.movingScales.join(',')} saved={profile.movingScales}
          onClose={() => setEditingScales(false)} onSaved={() => {
            setEditingScales(false);
            setVersion(current => current + 1);
          }} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  edit: { color: color.brand },
  company: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1 },
  muted: { color: color.body },
});
