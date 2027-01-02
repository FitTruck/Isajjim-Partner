import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { getMyProfile, updateServiceInfo } from '../../api/partnerApi';
import { getSchedule } from '../../api/quoteApi';
import { formatDayWithWeekday, parseDay } from '../../domain/format';
import {
  EMPTY_SERVICE_INFO, isWeeklyDayOff, selectableDates, toggle, toServiceInfoRequest, upcomingClosedDates,
} from '../../domain/partner';
import { useAction } from '../../hooks/useAction';
import { useLoad } from '../../hooks/useLoad';
import type { PartnerServiceInfo } from '../../types/partner';
import { Button } from '../../ui/Button';
import { Notice } from '../../ui/Card';
import { Icon, type IconName } from '../../ui/Icon';
import { BackHeader, LoadError, Loading, Screen, useAppNavigation } from '../../ui/Screen';
import { color, text } from '../../ui/theme';
import { monthsOf, monthTitle, weeksOf } from './calendar';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const header = <BackHeader title="임시 휴무일" />;

async function load() {
  const dates = selectableDates();
  const [profile, schedule] = await Promise.all([getMyProfile(), getSchedule(dates[0], dates[dates.length - 1])]);
  return { info: profile.serviceInfo ?? EMPTY_SERVICE_INFO, booked: schedule.map(({ movingDate }) => movingDate), dates };
}

type Loaded = Awaited<ReturnType<typeof load>>;

export default function ClosedDates() {
  const { data, error, reload } = useLoad(load);
  if (data) return <ClosedDatesForm {...data} />;
  return <Screen header={header}>{error ? <LoadError error={error} retry={reload} /> : <Loading />}</Screen>;
}

function ClosedDatesForm({ info, booked, dates }: Loaded) {
  const navigation = useAppNavigation();
  const [selected, setSelected] = useState(() => upcomingClosedDates(info));
  const { busy, run } = useAction();
  const save = () => run(async () => {
    await updateServiceInfo({ ...toServiceInfoRequest(info), closedDates: [...selected].sort() });
    navigation.goBack();
  });
  return (
    <Screen header={header} footer={<Button label="저장하기" busy={busy} onPress={save} />}>
      <Calendar info={info} booked={booked} dates={dates} selected={selected}
        onPress={date => setSelected(current => toggle(current, date))} />
      <Notice lines={[
        '고른 날에는 견적 요청이 오지 않아요',
        '그날 보낸 견적이 있으면 고객이 고를 수 없게 돼요',
        '예약된 날과 매주 쉬는 요일은 고를 수 없어요',
      ]} />
    </Screen>
  );
}

interface CalendarProps {
  info: PartnerServiceInfo;
  booked: string[];
  /** 고를 수 있는 기간의 모든 날. */
  dates: string[];
  selected: string[];
  onPress: (date: string) => void;
}

function Calendar({ info, booked, dates, selected, onPress }: CalendarProps) {
  const months = monthsOf(dates);
  const [index, setIndex] = useState(0);
  const month = months[index];
  const reasonOff = (date: string) => {
    if (date < dates[0] || date > dates[dates.length - 1]) return '고를 수 없음';
    if (booked.includes(date)) return '예약 있음';
    return isWeeklyDayOff(info, date) ? '매주 쉬는 요일' : null;
  };
  const move = (icon: IconName, label: string, next: number) => {
    const disabled = !months[next];
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled}
        onPress={() => setIndex(next)} style={[styles.move, disabled && styles.off]}>
        <Icon name={icon} />
      </Pressable>
    );
  };
  return (
    <View style={styles.calendar}>
      <View style={styles.week}>
        {move('back', '이전 달', index - 1)}
        <Text accessibilityLiveRegion="polite" style={[text.itemTitle, styles.month]}>{monthTitle(month)}</Text>
        {move('chevron-right', '다음 달', index + 1)}
      </View>
      <View style={styles.week}>
        {WEEKDAYS.map(day => <Text key={day} style={[text.caption, styles.weekday]}>{day}</Text>)}
      </View>
      {weeksOf(month).map((week, row) => (
        <View key={row} style={styles.week}>
          {week.map((date, column) => date
            ? <DayCell key={date} date={date} selected={selected.includes(date)} reasonOff={reasonOff(date)} onPress={onPress} />
            : <View key={column} style={styles.cell} />)}
        </View>
      ))}
    </View>
  );
}

interface DayCellProps { date: string; selected: boolean; reasonOff: string | null; onPress: (date: string) => void }

function DayCell({ date, selected, reasonOff, onPress }: DayCellProps) {
  // 이미 고른 날은 나중에 쉬는 요일이 되어도 지울 수 있어야 한다.
  const disabled = !!reasonOff && !selected;
  const label = formatDayWithWeekday(parseDay(date));
  return (
    <Pressable
      accessibilityRole="checkbox" accessibilityLabel={disabled ? `${label}, ${reasonOff}` : label}
      accessibilityState={{ checked: selected, disabled }} disabled={disabled} onPress={() => onPress(date)} style={styles.cell}
    >
      <View style={[styles.day, selected && styles.selected]}>
        <Text style={[text.rowStrong, disabled && styles.disabledText, selected && styles.selectedText]}>{Number(date.slice(8))}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  calendar: { gap: 4, padding: 12, borderRadius: 20, backgroundColor: color.card },
  week: { flexDirection: 'row', alignItems: 'center' },
  month: { flex: 1, textAlign: 'center' },
  move: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  weekday: { flex: 1, textAlign: 'center', color: color.hint },
  cell: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: color.black },
  selectedText: { color: '#FFF' },
  disabledText: { color: color.faint },
});
