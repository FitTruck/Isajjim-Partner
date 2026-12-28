import { expect, it } from '@jest/globals';
import { sentRoutes } from '../sentRoutes';

const names = (routes: { name: string }[]) => routes.map(route => route.name);
const stack = (...routes: string[]) => routes.map(name => ({ key: name, name }));

it('목록에서 들어왔으면 그 목록으로 돌아간다', () => {
  const routes = sentRoutes(stack('Home', 'Requests', 'QuoteDetail', 'QuoteWrite'), 7);
  expect(names(routes)).toEqual(['Home', 'Requests', 'QuoteSent']);
  expect(routes[1].key).toBe('Requests');
  expect(routes[2].params).toEqual({ quoteRequestId: 7 });
});

it('홈이나 알림에서 들어왔으면 보낸 견적 목록을 끼워 넣는다', () => {
  const routes = sentRoutes(stack('Home', 'Notifications', 'QuoteDetail', 'QuoteWrite'), 7);
  expect(names(routes)).toEqual(['Home', 'Notifications', 'Requests', 'QuoteSent']);
  expect(routes[2].params).toEqual({ tab: 'sent' });
});
