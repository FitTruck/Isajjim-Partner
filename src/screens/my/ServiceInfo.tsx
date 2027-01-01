import React, { useState } from 'react';
import { getMyProfile, updateServiceInfo } from '../../api/partnerApi';
import { EMPTY_SERVICE_INFO, serviceInfoError, toServiceInfoRequest } from '../../domain/partner';
import { useAction } from '../../hooks/useAction';
import { useLoad } from '../../hooks/useLoad';
import type { PartnerServiceInfo } from '../../types/partner';
import { Card, Notice } from '../../ui/Card';
import { BackHeader, LoadError, Loading, Screen, useAppNavigation } from '../../ui/Screen';
import { RegionChips, TruckSteppers } from './ServiceFields';
import { SubmitButton } from './SubmitButton';

const header = <BackHeader title="영업 정보 수정" />;

export default function ServiceInfo() {
  const { data, error, reload } = useLoad(getMyProfile);
  if (data) return <ServiceInfoForm saved={data.serviceInfo ?? EMPTY_SERVICE_INFO} />;
  return <Screen header={header}>{error ? <LoadError error={error} retry={reload} /> : <Loading />}</Screen>;
}

function ServiceInfoForm({ saved }: { saved: PartnerServiceInfo }) {
  const navigation = useAppNavigation();
  const [info, setInfo] = useState(saved);
  const { busy, run } = useAction();
  const save = () => run(async () => {
    await updateServiceInfo(toServiceInfoRequest(info));
    navigation.goBack();
  });
  const service = { info, onChange: setInfo };
  return (
    <Screen header={header} footer={<SubmitButton label="저장하기" value={info} error={serviceInfoError(info)} busy={busy} onPress={save} />}>
      <Card title="활동 지역"><RegionChips {...service} /></Card>
      <Card title="보유 트럭"><TruckSteppers {...service} /></Card>
      <Notice lines={['이사할 수 있는 날인지는 견적 요청을 받을 때마다 정하면 돼요', '이사 규모는 업체 정보에서 따로 수정할 수 있어요', '심사받은 사업자 정보는 여기서 바꿀 수 없어요']} />
    </Screen>
  );
}
