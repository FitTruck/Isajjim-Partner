import type { AppLogin } from '../api/appLogin';
export type RootStackParamList = {
  Gate: undefined;
  Login: undefined;
  AuthCallback: { accessToken?: string; refreshToken?: string; appLogin?: AppLogin; error?: string } | undefined;
  Application: undefined;

  Home: undefined;
  Requests: { tab?: 'new' | 'sent' | 'closed' } | undefined;
  Schedule: undefined;
  Chats: undefined;
  My: undefined;

  QuoteDetail: { quoteRequestId: number };
  QuoteWrite: { quoteRequestId: number };
  QuoteSent: { quoteRequestId: number };
  Belongings: { quoteRequestId: number };
  PriceChange: { quoteRequestId: number };
  CancelReservation: { quoteRequestId: number };

  ChatRoom: { roomId: number } | { customerId: number };
  ChatReport: { roomId: number };
  Notifications: undefined;

  Company: undefined;
  ServiceInfo: undefined;
  ClosedDates: undefined;
  Settlements: undefined;
  SettlementDetail: { settlementId: number; quoteRequestId?: never } | { quoteRequestId: number; settlementId?: never };
  SettlementAccount: undefined;
  NotificationSettings: undefined;
  Withdrawal: undefined;
  Info: { page: 'notice' | 'faq' | 'contact' | 'licenses' };
};

export type RouteName = keyof RootStackParamList;
