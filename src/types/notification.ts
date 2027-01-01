export type PartnerNotificationType =
  | 'REQUEST_RECEIVED' | 'QUOTE_SELECTED' | 'QUOTE_NOT_SELECTED' | 'PRICE_CHANGE_ANSWERED'
  | 'CANCELED_BY_CUSTOMER' | 'MOVING_COMPLETED' | 'ISSUE_REPORTED' | 'PAYMENT_COMPLETED' | 'SETTLEMENT_PAID'
  | 'PARTNER_APPROVED' | 'PARTNER_REJECTED';

export interface PartnerNotification {
  notificationId: number;
  // 서버에 종류가 추가돼도 목록은 보여야 하므로 모르는 값도 받는다.
  type: PartnerNotificationType | (string & {});
  title: string;
  body: string;
  quoteRequestId?: number;
  read: boolean;
  createdDate: string;
}
