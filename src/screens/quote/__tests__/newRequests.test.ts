import { expect, it } from '@jest/globals';
import { parseTime } from '../../../domain/format';
import { loadNewRequests } from '../newRequests';
import { quoteRequest } from '../testFixture';

const now = parseTime('2026-11-11T10:00:00');

it('다음 쪽에도 견적을 보낼 수 있는 요청이 있으면 중복 없이 센다', async () => {
  const latest = quoteRequest({ quoteRequestId: 3 });
  const full = quoteRequest({ quoteRequestId: 2, canSendQuote: false });
  const older = quoteRequest({ quoteRequestId: 1 });
  const requests = await loadNewRequests(async (status, page) => {
    expect(status).toBe('RECEIVED');
    return { content: page === 0 ? [latest, full] : [full, older], last: page === 1, totalElements: 3 };
  }, now);
  expect(requests).toEqual([latest, older]);
});

it('24시간이 지난 요청까지 읽으면 더 오래된 쪽은 조회하지 않는다', async () => {
  const old = quoteRequest({ canSendQuote: false, createdDate: '2026-11-10T09:59:59' });
  const requests = await loadNewRequests(async (_, page) => {
    expect(page).toBe(0);
    return { content: [old], last: false, totalElements: 2 };
  }, now);
  expect(requests).toEqual([]);
});
