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

const isExpired = ({ expiresAt }: QuoteRequest, now = Date.now()): boolean => parseTime(expiresAt) <= now;

/** 견적을 보내거나 고칠 수 없는 까닭. 서버는 되는지만 알려주므로 상태와 기한으로 가려낸다. */
export function closedReason({ request, estimate }: QuoteDetail, now = Date.now()): string[] {
  if (request.dayBooked) {
    return ['그날 이미 예약된 이사가 있어요',
      request.status === 'SENT' ? '고객도 지금은 이 견적을 고를 수 없어요' : '하루에 한 건만 예약할 수 있어요'];
  }
  const fixable = request.dayClosed ? { reason: '쉬는 날로 정한 날이에요', fix: '쉬는 날을 바꾸면' }
    : request.shortOfTrucks ? { reason: '이 이사에 필요한 트럭이 부족해요', fix: '보유 트럭을 고치면' } : null;
  if (fixable && request.status === 'SENT') return [fixable.reason, '고객도 지금은 이 견적을 고를 수 없어요'];
  if (fixable && !isExpired(request, now)) return [fixable.reason, `${fixable.fix} 견적을 보낼 수 있어요`];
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

export type SheetAction = Extract<DetailAction, 'decline' | 'withdraw' | 'request-completion'>;

/** 한 번 더 확인하는 시트의 문구. */
export function sheetText(action: SheetAction, request: QuoteRequest, now = Date.now()) {
  const expired = isExpired(request, now);
  const unavailable = request.dayBooked || request.dayClosed || request.shortOfTrucks;
  const fix = request.dayBooked ? '그날 예약이 취소되고' : request.dayClosed ? '쉬는 날을 바꾸고' : '보유 트럭을 고치고';
  const onceFree = `${fix} 견적 자리가 남아 있으면 기한 안에 다시 보낼 수 있어요`;
  switch (action) {
    case 'decline': {
      // 기한이 지난 요청에는 다시 보낼 수 있다고 적지 않는다.
      const again = expired ? [] : [unavailable ? onceFree : '기한 안에는 다시 견적을 보낼 수 있어요'];
      return { title: '이 요청을 넘길까요?', confirm: '요청 넘기기', cancel: '취소', lines: ['고객에게는 알리지 않아요', ...again] };
    }
    case 'withdraw': {
      const again = !expired && unavailable ? onceFree
        : !expired && request.canSendQuote ? '기한 안에는 다시 보낼 수 있어요' : '기한이 지나서 거두면 다시 보낼 수 없어요';
      return { title: '견적을 거둘까요?', confirm: '견적 거두기', cancel: '그대로 두기', lines: ['고객이 이 견적을 볼 수 없게 돼요', again] };
    }
    case 'request-completion':
      return { title: '이사를 마쳤나요?', confirm: '완료 요청하기', cancel: '아직이에요',
        lines: ['고객에게 이사 완료를 눌러 달라고 알려요', '빠진 짐이 없는지 확인해 주세요'] };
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
        notice: withSettlementNotice(detail.payment, '이사가 완료됐어요', '입금 날짜는 정산 내역에서 볼 수 있어요'),
        buttons: [],
      };
    case 'CANCELED': return { title: '이사 상세', notice: ['예약이 취소됐어요', request.canceledBy === 'SYSTEM' ? '그날 다른 이사를 받을 수 있어요' : '고객이 낸 돈은 모두 환불돼요'], buttons: [] };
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
