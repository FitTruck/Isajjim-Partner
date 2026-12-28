import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { updateMovingScales } from '../../api/partnerApi';
import { movingScaleChange, toggle } from '../../domain/partner';
import { SCALE_LABELS } from '../../domain/quote';
import { useAction } from '../../hooks/useAction';
import type { MovingScale } from '../../types/partner';
import { Chips } from '../../ui/Form';
import { ConfirmSheet } from '../../ui/Sheet';

interface Props {
  saved: MovingScale[];
  onClose: () => void;
  onSaved: () => void;
}

const options = (['SMALL', 'FAMILY'] as const).map(value => ({ value, label: SCALE_LABELS[value] }));

export function MovingScalesSheet({ saved, onClose, onSaved }: Props) {
  const [selected, setSelected] = useState(saved);
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const { busy, run } = useAction();
  const change = movingScaleChange(saved, selected);
  const canKeepFamily = saved.includes('FAMILY');
  const save = () => run(async () => {
    await updateMovingScales(selected);
    onSaved();
  });

  if (!canKeepFamily && saved.includes('SMALL')) {
    return (
      <ConfirmSheet title="소형 이사만 등록되어 있어요" onClose={onClose}
        lines={['이사 규모는 하나 이상 등록해야 해요.', '가정 이사를 추가하려면 관리자 승인이 필요해요.']} />
    );
  }

  if (confirmRemoval) {
    return (
      <ConfirmSheet title="가정 이사를 제외할까요?" lines={['앞으로 소형 이사 요청만 받아요.', '가정 이사를 다시 추가하려면 관리자 승인이 필요해요.']}
        confirm="가정 이사 제외하기" cancel="돌아가기" busy={busy} onConfirm={save} onClose={() => setConfirmRemoval(false)} />
    );
  }

  const lines = [selected.length ? '진행 가능한 이사를 모두 골라 주세요' : '이사 규모를 하나 이상 골라 주세요'];
  if (!canKeepFamily) lines.push('가정 이사를 추가하려면 관리자 승인이 필요해요');
  return (
    <ConfirmSheet title="이사 규모 수정" lines={lines} confirm="저장하기" cancel="닫기" busy={busy}
      disabled={change !== 'save' && change !== 'removeFamily'} onClose={onClose}
      onConfirm={change === 'removeFamily' ? () => setConfirmRemoval(true) : save}>
      <View style={styles.choices}>
        <Chips options={options.filter(({ value }) => value !== 'FAMILY' || canKeepFamily)} selected={selected}
          onPress={value => { if (!busy) setSelected(current => toggle(current, value)); }} />
      </View>
    </ConfirmSheet>
  );
}

const styles = StyleSheet.create({ choices: { alignItems: 'center' } });
