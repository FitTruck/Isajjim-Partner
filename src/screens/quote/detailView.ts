import type { QuoteDetail, QuoteRequest } from '../../types/quote';
import { truckSummary } from '../../domain/estimate';
import { formatDayWithWeekday, parseDay, parseTime } from '../../domain/format';
import { moveView, quoteStatus, SCALE_LABELS, withSettlementNotice, type InfoRow } from '../../domain/quote';

export type DetailAction = 'write' | 'decline' | 'withdraw' | 'price-change' | 'cancel' | 'request-completion';
export interface DetailButton { label: string; action: DetailAction; kind: 'primary' | 'gray' | 'text' }
export interface DetailView {
  title: string;
  status: string;
  rows: InfoRow[];
  notice: string[];
  buttons: DetailButton[];
  inlineButtons?: DetailButton[];
}

const CLOSED = ['요청이 마감됐어요', '고객이 다른 업체를 골랐거나 요청을 취소했어요'];

export const isExpired = ({ expiresAt }: QuoteRequest, now = Date.now()): boolean => parseTime(expiresAt) <= now;

/** 견적을 보내거나 고칠 수 없는 까닭. 서버는 되는지만 알려주므로 상태와 기한으로 가려낸다. */
export function closedReason({ request, estimate }: QuoteDetail, now = Date.now()): string[] {
  switch (request.status) {
    case 'SENT': return ['견적을 고칠 수 있는 기한이 지났어요', '고객은 보낸 견적을 계속 고를 수 있어요'];
    case 'RECEIVED':
    case 'DECLINED':
      // 고객이 견적을 더 받지 않으면 서버는 이사 정보를 주지 않는다.
      if (!estimate) return CLOSED;
      return isExpired(request, now)
        ? ['견적을 보낼 수 있는 기한이 지났어요']
        : ['받을 수 있는 견적이 모두 찼어요', '다른 업체가 견적을 거두면 보낼 수 있어요'];
    case 'CLOSED': return CLOSED;
    default: return ['지금은 견적을 보낼 수 없어요'];
  }
}

const WRITE: DetailButton = { label: '견적 작성하기', action: 'write', kind: 'primary' };
const DECLINE: DetailButton = { label: '이 요청 넘기기', action: 'decline', kind: 'text' };
const EDIT: DetailButton = { label: '견적 고치기', action: 'write', kind: 'primary' };
const WITHDRAW: DetailButton = { label: '견적 거두기', action: 'withdraw', kind: 'text' };

function reservedView(detail: QuoteDetail, completionRequested: boolean, now: number): Omit<DetailView, 'rows'> {
  const { status, notice, priceChangeLabel, completionLabel } = moveView(detail, completionRequested, now);
  const reservation: DetailButton[] = [
    { label: priceChangeLabel, action: 'price-change', kind: completionLabel || detail.request.proposedPrice != null ? 'gray' : 'primary' },
    { label: '예약 취소하기', action: 'cancel', kind: 'text' },
  ];
  if (!completionLabel) return { title: '이사 상세', status, notice, buttons: reservation };
  return {
    title: '이사 상세', status, notice,
    buttons: [{ label: completionLabel, action: 'request-completion', kind: completionRequested ? 'gray' : 'primary' }],
    inlineButtons: reservation,
  };
}

function requestView(detail: QuoteDetail, now: number): Pick<DetailView, 'title' | 'notice' | 'buttons'> {
  const { request } = detail;
  const notice = request.canSendQuote ? [] : closedReason(detail, now);
  switch (request.status) {
    case 'SENT': return { title: '보낸 견적', notice, buttons: request.canSendQuote ? [EDIT, WITHDRAW] : [WITHDRAW] };
    case 'RECEIVED': return { title: '견적 요청 상세', notice, buttons: request.canSendQuote ? [WRITE, DECLINE] : [DECLINE] };
    case 'DECLINED': return { title: '견적 요청 상세', notice, buttons: request.canSendQuote ? [WRITE] : [] };
    case 'COMPLETED':
      return {
        title: '이사 상세',
        notice: withSettlementNotice(detail.payment, '고객이 이사 완료를 확인했어요', '입금 날짜는 정산 내역에서 볼 수 있어요'),
        buttons: [],
      };
    case 'CANCELED': return { title: '이사 상세', notice: ['예약이 취소됐어요', '고객이 낸 돈은 모두 환불돼요'], buttons: [] };
    default: return { title: '견적 요청 상세', notice, buttons: [] };
  }
}

/** 요청 하나의 상태에 맞는 상세 화면. */
export function detailView(detail: QuoteDetail, completionRequested: boolean, now = Date.now()): DetailView {
  const { request, estimate } = detail;
  const date = formatDayWithWeekday(parseDay(request.movingDate));
  const booked = request.status === 'SELECTED' || request.status === 'COMPLETED';
  const rows = booked
    ? [{ label: request.status === 'SELECTED' ? '이사 예정일' : '이사 날짜', value: date }, { label: '운반 차량', value: truckSummary(estimate) }]
    : [{ label: '이사 희망일', value: date }, { label: '이사 규모', value: SCALE_LABELS[request.movingScale] }];
  if (request.status === 'SELECTED') return { ...reservedView(detail, completionRequested, now), rows };
  const { before = '', strong = '', after = '' } = quoteStatus(request, now);
  return { ...requestView(detail, now), status: before + strong + after, rows };
}
