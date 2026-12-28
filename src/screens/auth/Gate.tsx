import React, { useEffect, useState } from 'react';
import { getMyApplication } from '../../api/partnerApi';
import { getAccessToken } from '../../auth/tokenStorage';
import { useAction } from '../../hooks/useAction';
import { Button } from '../../ui/Button';
import { LoadError, Loading, Screen, useAppNavigation } from '../../ui/Screen';
import { enterApp, logOut } from './session';

/** 로그인과 승인 상태를 보고 첫 화면을 정한다. */
export default function Gate() {
  const navigation = useAppNavigation();
  const [error, setError] = useState<unknown>();
  const [attempt, setAttempt] = useState(0);
  const { busy, run } = useAction();

  useEffect(() => {
    if (!getAccessToken()) {
      navigation.replace('Login');
      return;
    }
    let active = true;
    getMyApplication().then(
      application => {
        if (!active) return;
        if (application?.approvalStatus === 'APPROVED') enterApp();
        else navigation.replace('Application');
      },
      (reason: unknown) => { if (active) setError(reason); },
    );
    return () => { active = false; };
  }, [attempt, navigation]);

  const retry = () => {
    setError(undefined);
    setAttempt(current => current + 1);
  };

  if (!error) return <Screen white header={null}><Loading /></Screen>;
  return (
    <Screen white header={null} footer={<Button kind="text" label="로그아웃" busy={busy} onPress={() => run(logOut)} />}>
      <LoadError error={error} retry={retry} />
    </Screen>
  );
}
