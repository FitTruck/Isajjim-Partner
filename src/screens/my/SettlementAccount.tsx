import React, { useState } from 'react';
import { getSettlementAccount, saveSettlementAccount } from '../../api/partnerApi';
import { accountError } from '../../domain/settlement';
import { useAction } from '../../hooks/useAction';
import { useLoad } from '../../hooks/useLoad';
import type { SettlementAccount as Account } from '../../types/settlement';
import { Card, Notice } from '../../ui/Card';
import { Input } from '../../ui/Form';
import { BackHeader, LoadError, Loading, Screen, useAppNavigation } from '../../ui/Screen';
import { SubmitButton } from './SubmitButton';

const header = <BackHeader title="정산 계좌" />;
const MAX_ACCOUNT_DIGITS = 20;

export default function SettlementAccount() {
  const { data, error, reload } = useLoad(getSettlementAccount);
  if (data !== undefined) return <AccountForm saved={data} />;
  return <Screen header={header}>{error ? <LoadError error={error} retry={reload} /> : <Loading />}</Screen>;
}

/** 저장된 계좌번호는 가려져서 온다. 입력칸에 채우지 않고 자리에만 보여주고 새로 입력받는다. */
function AccountForm({ saved }: { saved: Partial<Account> | null }) {
  const navigation = useAppNavigation();
  const [account, setAccount] = useState<Account>({
    bankName: saved?.bankName ?? '', accountNumber: '', holderName: saved?.holderName ?? '',
  });
  const { busy, run } = useAction();
  const change = (patch: Partial<Account>) => setAccount(current => ({ ...current, ...patch }));
  const save = () => run(async () => {
    await saveSettlementAccount({ ...account, bankName: account.bankName.trim(), holderName: account.holderName.trim() });
    navigation.goBack();
  });
  return (
    <Screen header={header} footer={<SubmitButton label="저장하기" value={account} error={accountError(account)} busy={busy} onPress={save} />}>
      <Card title="은행">
        <Input label="은행" placeholder="국민은행" value={account.bankName} maxLength={50} onChangeText={bankName => change({ bankName })} />
      </Card>
      <Card title="계좌번호">
        <Input label="계좌번호" placeholder={saved?.accountNumber ?? '숫자만 입력해 주세요'} value={account.accountNumber} keyboardType="number-pad"
          onChangeText={value => change({ accountNumber: value.replace(/\D/g, '').slice(0, MAX_ACCOUNT_DIGITS) })} />
      </Card>
      <Card title="예금주">
        <Input label="예금주" placeholder="홍길동" value={account.holderName} maxLength={100} onChangeText={holderName => change({ holderName })} />
      </Card>
      <Notice lines={['계좌번호는 숫자만 적어 주세요', '저장한 뒤에는 뒤 네 자리만 보여요']} />
    </Screen>
  );
}
