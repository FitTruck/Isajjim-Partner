import { getSettlements } from '../../api/partnerApi';
import { totalPayout } from '../../domain/settlement';
import { allPages } from './paging';

const PAGE_SIZE = 100;

/** 아직 입금되지 않은 정산의 합계. */
export async function getPendingPayout(): Promise<number> {
  return totalPayout(await allPages(page => getSettlements(page, 'PENDING', PAGE_SIZE), item => item.settlementId));
}
