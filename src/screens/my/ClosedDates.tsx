import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { closedDateSummary, selectableDates, toggle } from '../../domain/partner';
import { formatDayWithWeekday, parseDay } from '../../domain/format';
import { Select } from '../../ui/Form';
import { Icon, type IconName } from '../../ui/Icon';
import { ConfirmSheet } from '../../ui/Sheet';
import { color, text } from '../../ui/theme';
import { monthsOf, monthTitle, weeksOf } from './calendar';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

interface Props { dates: string[]; onChange: (dates: string[]) => void }

export function ClosedDatesSelect({ dates, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const chosen = dates.length > 0;
  return (
    <View>
      <Select label="쉬는 날" value={closedDateSummary(dates, ', ')} placeholder="쉬는 날을 골라 주세요" onPress={() => setOpen(true)}
        icon={chosen ? <View style={styles.clear} /> : undefined} />
      {/* 버튼 안의 버튼은 화면 낭독기가 찾지 못하므로 입력칸 위에 따로 얹는다. */}
      {chosen && (
        <View pointerEvents="box-none" style={styles.clearArea}>
          <Pressable accessibilityRole="button" accessibilityLabel="쉬는 날 지우기" hitSlop={10} onPress={() => onChange([])}
            style={[styles.clear, styles.clearButton]}>
            <Icon name="clear" />
          </Pressable>
        </View>
      )}
      {open && <ClosedDatesSheet dates={dates} onClose={() => setOpen(false)} onConfirm={next => { onChange(next); setOpen(false); }} />}
    </View>
  );
}

function ClosedDatesSheet({ dates, onClose, onConfirm }: { dates: string[]; onClose: () => void; onConfirm: (dates: string[]) => void }) {
  const [draft, setDraft] = useState(dates);
  return (
    <ConfirmSheet title="쉬는 날" lines={['이사하지 않는 날을 모두 골라 주세요']} confirm="선택 완료" cancel="닫기"
      onConfirm={() => onConfirm([...draft].sort())} onClose={onClose}>
      <Calendar selected={draft} onPress={date => setDraft(current => toggle(current, date))} />
    </ConfirmSheet>
  );
}

function Calendar({ selected, onPress }: { selected: string[]; onPress: (date: string) => void }) {
  const [selectable] = useState(() => selectableDates());
  const months = monthsOf(selectable);
  const [index, setIndex] = useState(0);
  const month = months[index];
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
            ? <DayCell key={date} date={date} selected={selected.includes(date)} onPress={onPress}
                disabled={date < selectable[0] || date > selectable[selectable.length - 1]} />
            : <View key={column} style={styles.cell} />)}
        </View>
      ))}
    </View>
  );
}

interface DayCellProps { date: string; selected: boolean; disabled: boolean; onPress: (date: string) => void }

function DayCell({ date, selected, disabled, onPress }: DayCellProps) {
  return (
    <Pressable
      accessibilityRole="checkbox" accessibilityLabel={formatDayWithWeekday(parseDay(date))}
      accessibilityState={{ checked: selected, disabled }} disabled={disabled} onPress={() => onPress(date)} style={styles.cell}
    >
      <View style={[styles.day, selected && styles.selected]}>
        <Text style={[text.rowStrong, disabled && styles.disabledText, selected && styles.selectedText]}>{Number(date.slice(8))}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  clear: { width: 24, height: 24 },
  clearArea: { ...StyleSheet.absoluteFillObject, alignItems: 'flex-end', justifyContent: 'center', paddingRight: 13 },
  clearButton: { borderRadius: 12, backgroundColor: color.gray },
  calendar: { gap: 4, padding: 12, borderRadius: 20, backgroundColor: color.card },
  week: { flexDirection: 'row', alignItems: 'center' },
  month: { flex: 1, textAlign: 'center' },
  move: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  weekday: { flex: 1, textAlign: 'center', color: color.hint },
  cell: { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center' },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: color.black },
  selectedText: { color: '#FFF' },
  disabledText: { color: color.faint },
});
