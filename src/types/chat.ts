import type { QuoteStatus } from './quote';

export interface ChatQuote {
  quoteRequestId: number;
  status: QuoteStatus;
  movingDate: string;
  startArea: string;
  endArea: string;
  price?: number;
}

export interface ChatRoom {
  roomId: number;
  creatorId: number;
  targetId: number;
  target: { name: string; profileImageUrl?: string };
  lastMessageContent?: string;
  lastMessageAt?: string;
  unreadCount: number;
  myRole?: 'CUSTOMER' | 'PARTNER';
  blockedByMe?: boolean;
  quote?: ChatQuote;
}

export interface ChatMessage {
  messageId: number;
  roomId: number;
  senderId: number;
  content: string;
  type: 'TEXT' | 'IMAGE';
  createdAt: string;
}

export interface ChatMessagePage {
  messages: ChatMessage[];
  hasNext: boolean;
  page: number;
  size: number;
}

export interface ChatRoomUpdate {
  roomId: number;
  lastMessageContent?: string;
  lastMessageAt?: string;
  unreadCount: number;
  myRole?: 'CUSTOMER' | 'PARTNER';
}

export type ReportReason = 'ABUSE' | 'FRAUD' | 'OFF_APP_DEAL' | 'SPAM' | 'SEXUAL' | 'OTHER';
