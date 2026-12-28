export type SettlementStatus = 'PENDING' | 'PAID';

export interface Settlement {
  settlementId: number;
  quoteRequestId: number;
  paidAmount: number;
  feeAmount: number;
  payoutAmount: number;
  status: SettlementStatus;
  dueDate: string;
  paidOutAt?: string;
}

export interface SettlementAccount {
  bankName: string;
  accountNumber: string;
  holderName: string;
}
