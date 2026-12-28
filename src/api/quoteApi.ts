import api from './axiosInstance';
import type { Page, QuoteDetail, QuoteRequest, QuoteStatus } from '../types/quote';

const REQUESTS = '/api/v1/partner/quote-requests';

export async function getQuoteRequests(status: QuoteStatus, page = 0, size = 20): Promise<Page<QuoteRequest>> {
  return (await api.get(REQUESTS, { params: { status, page, size } })).data.data;
}

export async function getSchedule(from: string, to: string): Promise<QuoteRequest[]> {
  return (await api.get('/api/v1/partner/schedule', { params: { from, to } })).data.data;
}

export async function getQuoteDetail(id: number): Promise<QuoteDetail> {
  return (await api.get(`${REQUESTS}/${id}`)).data.data;
}

export async function sendQuote(id: number, price: number, message: string): Promise<QuoteRequest> {
  return (await api.put(`${REQUESTS}/${id}/quote`, { price, message: message.trim() || undefined })).data.data;
}

export async function withdrawQuote(id: number): Promise<void> {
  await api.delete(`${REQUESTS}/${id}/quote`);
}

export async function declineRequest(id: number): Promise<void> {
  await api.post(`${REQUESTS}/${id}/decline`);
}

export async function proposePrice(id: number, price: number, reason: string): Promise<void> {
  await api.put(`${REQUESTS}/${id}/price-change`, { price, reason: reason.trim() });
}

export async function cancelReservation(id: number, reason: string): Promise<void> {
  await api.post(`${REQUESTS}/${id}/cancel`, { reason: reason.trim() });
}

export async function requestCompletion(id: number): Promise<void> {
  await api.post(`${REQUESTS}/${id}/completion-request`);
}
