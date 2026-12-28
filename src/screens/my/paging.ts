import type { RootStackParamList } from '../../types/navigation';
import type { Page, QuoteRequest } from '../../types/quote';
import type { Settlement } from '../../types/settlement';

/** 단건 조회 API가 없어 입금 상태와 목록 순서가 바뀌어도 ID로 찾는다. */
export async function findSettlement(
  params: RootStackParamList['SettlementDetail'], load: (page: number) => Promise<Page<Settlement>>,
): Promise<Settlement | null> {
  const field = params.settlementId === undefined ? 'quoteRequestId' : 'settlementId';
  for (let page = 0; ; page++) {
    const { content, last } = await load(page);
    const settlement = content.find(item => item[field] === params[field]);
    if (settlement) return settlement;
    if (last || !content.length) return null;
  }
}

/** 합계처럼 전부 있어야 하는 값을 위해 모든 쪽을 불러온다. 그사이 쪽 경계가 밀려 다시 온 항목은 한 번만 담는다. */
export async function allPages<T>(load: (page: number) => Promise<Page<T>>, idOf: (item: T) => number): Promise<T[]> {
  const items = new Map<number, T>();
  for (let page = 0; ; page++) {
    const { content, last } = await load(page);
    for (const item of content) items.set(idOf(item), item);
    if (last || !content.length) return [...items.values()];
  }
}

/** 정산에는 출발지와 이사한 날이 없어 완료한 이사에서 찾는다. 다 찾으면 다음 쪽을 부르지 않는다. */
export async function findMoves(
  requestIds: number[], load: (page: number) => Promise<Page<QuoteRequest>>,
): Promise<Map<number, QuoteRequest>> {
  const missing = new Set(requestIds);
  const found = new Map<number, QuoteRequest>();
  for (let page = 0; missing.size; page++) {
    const { content, last } = await load(page);
    for (const move of content) if (missing.delete(move.quoteRequestId)) found.set(move.quoteRequestId, move);
    if (last || !content.length) break;
  }
  return found;
}
