import type { Settlement, SettlementAccount } from '../types/settlement';
import { dayOf, formatDay, parseDay, parseTime } from './format';
import type { Badge } from './quote';

export const settlementBadge = ({ status }: Pick<Settlement, 'status'>): Badge =>
  status === 'PAID' ? { label: '입금 완료', tone: 'green' } : { label: '입금 예정', tone: 'orange' };

export const settlementDate = ({ status, dueDate, paidOutAt }: Settlement): string =>
  status === 'PAID' && paidOutAt ? formatDay(dayOf(parseTime(paidOutAt))) : `${formatDay(parseDay(dueDate))}까지`;

export const totalPayout = (settlements: Settlement[]): number =>
  settlements.reduce((sum, item) => sum + item.payoutAmount, 0);

export function accountError({ bankName, accountNumber, holderName }: SettlementAccount): string | null {
  if (!bankName.trim()) return '은행을 입력해 주세요';
  if (!/^\d{8,20}$/.test(accountNumber)) return '계좌번호는 숫자 8~20자리로 입력해 주세요';
  return holderName.trim() ? null : '예금주를 입력해 주세요';
}
