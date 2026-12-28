import type { QuoteRequest } from '../../types/quote';

export const quoteRequest = (over: Partial<QuoteRequest> = {}): QuoteRequest => ({
  quoteRequestId: 1, status: 'RECEIVED', movingDate: '2026-11-24', movingScale: 'FAMILY', startArea: '서울 강남구 역삼동',
  endArea: '서울 송파구 잠실동', expiresAt: '2026-11-11T18:00:00', canSendQuote: true, createdDate: '2026-11-10T18:00:00', ...over,
});
