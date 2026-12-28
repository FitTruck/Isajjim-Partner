import type { RouteName, RootStackParamList } from '../../types/navigation';

interface StackRoute { key?: string; name: string; params?: object }

const route = <Name extends RouteName>(name: Name, params: RootStackParamList[Name] & object): StackRoute => ({ name, params });

/** 견적을 보낸 뒤의 화면 순서. 뒤로 가면 작성 화면이나 상세가 아니라 목록이 나온다. */
export function sentRoutes(routes: readonly StackRoute[], quoteRequestId: number): StackRoute[] {
  const list = routes.findIndex(({ name }) => name === 'Requests');
  const before = list >= 0 ? routes.slice(0, list + 1)
    : [...routes.filter(({ name }) => name !== 'QuoteDetail' && name !== 'QuoteWrite'), route('Requests', { tab: 'sent' })];
  return [...before, route('QuoteSent', { quoteRequestId })];
}
