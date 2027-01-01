import React from 'react';
import { StyleSheet, Text, View, type KeyboardTypeOptions } from 'react-native';
import { applicationError, formatBusinessNumber, formatPhone, type ApplicationForm } from '../../domain/partner';
import { PartnerBrand } from '../../ui/Brand';
import { Button } from '../../ui/Button';
import { Field, Input } from '../../ui/Form';
import { Screen } from '../../ui/Screen';
import { text } from '../../ui/theme';
import { DaysOffChips, RegionChips, TruckSelect } from '../my/ServiceFields';
import { SubmitButton } from '../my/SubmitButton';
import { Heading } from './Heading';
import { LicensePhoto } from './LicensePhoto';

type TextField = 'companyName' | 'representativeName' | 'businessRegistrationNumber' | 'businessAddress' | 'contactPhone';
const MAX_TEXT = 255;
const MAX_INTRODUCTION = 4000;

const FIELDS: { field: TextField; label: string; placeholder: string; keyboard?: KeyboardTypeOptions; format?: (value: string) => string }[] = [
  { field: 'companyName', label: '업체명', placeholder: '이사찜 이사' },
  { field: 'representativeName', label: '대표자명', placeholder: '홍길동' },
  { field: 'businessRegistrationNumber', label: '사업자등록번호', placeholder: '123-45-67890', keyboard: 'number-pad', format: formatBusinessNumber },
  { field: 'businessAddress', label: '사업장 주소', placeholder: '서울 강남구 테헤란로 123' },
  { field: 'contactPhone', label: '연락처', placeholder: '010-1234-5678', keyboard: 'phone-pad', format: formatPhone },
];

interface Props {
  form: ApplicationForm;
  onChange: (patch: Partial<ApplicationForm>) => void;
  onSubmit: () => void;
  onBack: () => void;
  busy: boolean;
}

export function FormStep({ form, onChange, onSubmit, onBack, busy }: Props) {
  const service = { info: form.serviceInfo, onChange: (serviceInfo: ApplicationForm['serviceInfo']) => onChange({ serviceInfo }) };
  const footer = (
    <>
      <SubmitButton label="신청하기" value={form} error={applicationError(form)} busy={busy} onPress={onSubmit} />
      <Button kind="text" label="이전" disabled={busy} onPress={onBack} />
    </>
  );
  return (
    <Screen white header={<PartnerBrand />} footer={footer}>
      <View style={styles.form}>
        <Heading title={'업체 정보를\n입력해 주세요'} description="입력한 정보를 보고 맞는 고객을 연결해 드려요" />
        <Text accessibilityRole="header" style={text.section}>기본 정보</Text>
        {FIELDS.map(({ field, label, placeholder, keyboard, format = value => value }) => (
          <Field key={field} label={label}>
            <Input label={label} placeholder={placeholder} value={form[field]} keyboardType={keyboard} maxLength={MAX_TEXT}
              onChangeText={value => onChange({ [field]: format(value) })} />
          </Field>
        ))}
        <Field label="사업자등록증">
          <LicensePhoto url={form.businessRegistrationImageUrl} onChange={businessRegistrationImageUrl => onChange({ businessRegistrationImageUrl })} />
        </Field>
        <Text accessibilityRole="header" style={text.section}>이사 정보</Text>
        <Field label="어느 지역에서 활동하나요?"><RegionChips {...service} /></Field>
        <Field label="어떤 트럭을 몇 대 갖고 있나요?"><TruckSelect {...service} /></Field>
        <Field label="[선택] 매주 쉬는 요일이 있나요?"><DaysOffChips {...service} /></Field>
        <Field label="[선택] 업체를 소개해 주세요">
          <Input label="업체 소개" placeholder="예) 포장이사 경력 10년이에요" value={form.introduction} multiline maxLength={MAX_INTRODUCTION}
            onChangeText={introduction => onChange({ introduction })} />
        </Field>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({ form: { gap: 24, paddingBottom: 8 } });
