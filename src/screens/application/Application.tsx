import React, { useEffect, useState } from 'react';
import { AppState, BackHandler, Platform } from 'react-native';
import { createApplication, deleteApplication, getMyApplication, updateApplication } from '../../api/partnerApi';
import { EMPTY_APPLICATION, toApplicationRequest, toForm, type ApplicationForm } from '../../domain/partner';
import { useAction } from '../../hooks/useAction';
import { useLoad } from '../../hooks/useLoad';
import { PartnerBrand } from '../../ui/Brand';
import { LoadError, Loading, Screen } from '../../ui/Screen';
import { enterApp, logOut, registerPush } from '../auth/session';
import { FormStep } from './FormStep';
import { ScaleStep } from './ScaleStep';
import { StatusView } from './StatusView';
import { applicationView, previousStep, type Step } from './step';

export default function Application() {
  // 신청하거나 취소하면 번호를 올려 서버의 상태를 처음부터 다시 읽는다.
  const [version, setVersion] = useState(0);
  const { data: profile, error, reload, refresh, refreshing } = useLoad(getMyApplication, version);
  const [step, setStep] = useState<Step | null>(null);
  const [form, setForm] = useState(EMPTY_APPLICATION);
  const { busy, run } = useAction();

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void reload(); });
    return () => subscription.remove();
  }, [reload]);

  // 심사 결과를 알림으로 받으려면 승인되기 전에 기기를 등록해야 한다.
  const waiting = profile?.approvalStatus === 'PENDING';
  useEffect(() => { if (waiting) registerPush(); }, [waiting]);

  const view = profile === undefined ? null : applicationView(profile, step);
  const previous = view ? previousStep(view, !!profile) : undefined;
  useEffect(() => {
    if (Platform.OS !== 'android' || previous === undefined) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) setStep(previous);
      return true;
    });
    return () => subscription.remove();
  }, [previous, busy]);

  if (profile === undefined || view === null) {
    return <Screen white header={<PartnerBrand />}>{error ? <LoadError error={error} retry={reload} /> : <Loading />}</Screen>;
  }

  const change = (patch: Partial<ApplicationForm>) => setForm(current => ({ ...current, ...patch }));
  const back = previous === undefined ? undefined : () => setStep(previous);
  // 그사이 심사가 끝났거나 이미 신청한 계정이면 오류를 알린 뒤 새 상태를 보여준다.
  const send = (request: () => Promise<unknown>) => run(async () => {
    await request();
    setStep(null);
    setVersion(current => current + 1);
  }, () => { void reload(); });

  if (view === 'scale') {
    return <ScaleStep scales={form.movingScales} onChange={movingScales => change({ movingScales })}
      onNext={() => setStep('form')} onBack={back} onLogOut={() => run(logOut)} busy={busy} />;
  }
  if (view === 'form') {
    const submit = () => send(() => (profile ? updateApplication : createApplication)(toApplicationRequest(form)));
    return <FormStep form={form} onChange={change} onSubmit={submit} onBack={() => setStep('scale')} busy={busy} />;
  }
  const edit = () => {
    if (!profile) return;
    setForm(toForm(profile));
    setStep('scale');
  };
  const cancel = () => send(async () => {
    await deleteApplication();
    setForm(EMPTY_APPLICATION);
  });
  return profile && (
    <StatusView profile={profile} onStart={enterApp} onEdit={edit} onCancel={cancel} onLogOut={() => run(logOut)}
      busy={busy} onRefresh={refresh} refreshing={refreshing} />
  );
}
