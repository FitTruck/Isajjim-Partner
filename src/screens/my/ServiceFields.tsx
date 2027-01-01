import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { DAYS, MAX_TRUCKS, REGIONS, toggle, truckCountSummary, TRUCKS, weeklyDaysOff } from '../../domain/partner';
import type { PartnerServiceInfo } from '../../types/partner';
import { Chips, Select, Stepper } from '../../ui/Form';
import { ConfirmSheet } from '../../ui/Sheet';
import { color } from '../../ui/theme';

interface Props { info: PartnerServiceInfo; onChange: (info: PartnerServiceInfo) => void }

export function RegionChips({ info, onChange }: Props) {
  return <Chips options={REGIONS} selected={info.regions} onPress={region => onChange({ ...info, regions: toggle(info.regions, region) })} />;
}

/** 고른 요일이 쉬는 요일이다. */
export function DaysOffChips({ info, onChange }: Props) {
  return <Chips options={DAYS} selected={weeklyDaysOff(info)} onPress={day => onChange({ ...info, availableDays: toggle(info.availableDays, day) })} />;
}

export function TruckSteppers({ info, onChange }: Props) {
  return (
    <View style={styles.trucks}>
      {TRUCKS.map(({ field, label }) => (
        <Stepper key={field} label={label} value={info[field]} max={MAX_TRUCKS} onChange={count => onChange({ ...info, [field]: count })} />
      ))}
    </View>
  );
}

export function TruckSelect({ info, onChange }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Select label="보유 트럭" value={truckCountSummary(info)} placeholder="트럭을 골라 주세요" onPress={() => setOpen(true)} />
      {open && <TruckSheet info={info} onClose={() => setOpen(false)} onChange={next => { onChange(next); setOpen(false); }} />}
    </>
  );
}

function TruckSheet({ info, onChange, onClose }: Props & { onClose: () => void }) {
  const [draft, setDraft] = useState(info);
  return (
    <ConfirmSheet title="보유 트럭" lines={['갖고 있는 트럭의 수를 골라 주세요']} confirm="선택 완료" cancel="닫기"
      onConfirm={() => onChange(draft)} onClose={onClose}>
      <View style={styles.sheet}><TruckSteppers info={draft} onChange={setDraft} /></View>
    </ConfirmSheet>
  );
}

const styles = StyleSheet.create({
  trucks: { gap: 12 },
  sheet: { padding: 16, borderRadius: 20, backgroundColor: color.card },
});
