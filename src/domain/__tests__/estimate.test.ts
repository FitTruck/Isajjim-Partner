import { expect, it } from '@jest/globals';
import type { Estimate } from '../../types/quote';
import { belongings, belongingsSummary, locationView, truckSummary } from '../estimate';
import { notificationDestination, pushDestination } from '../notification';

const estimate: Estimate = {
  estimateId: 1,
  images: [
    { imageId: 1, imageUrl: 'a', furnitureList: [{ furnitureId: 1, label: 'CHAIR', quantity: 3 }, { furnitureId: 2, label: 'TV', quantity: 1 }] },
    { imageId: 2, imageUrl: 'b', furnitureList: [{ furnitureId: 3, label: 'CHAIR', quantity: 1 }, { furnitureId: 4, label: 'TOILET', quantity: 0 }] },
  ],
  items: [
    { category: 'TRUCK', itemType: 'TRUCK_5_TON', quantity: 1 }, { category: 'TRUCK', itemType: 'TRUCK_1_TON', quantity: 0 },
    { category: 'BOX', itemType: 'BOX_5', quantity: 6 },
  ],
};

it('사진마다 나뉜 짐을 합치고 옮기지 않는 것은 뺀다', () => {
  const items = belongings(estimate);
  expect(items).toEqual([{ name: '의자', quantity: 4 }, { name: 'TV', quantity: 1 }, { name: '우체국 5호 박스', quantity: 6 }]);
  expect(belongingsSummary(items)).toBe('3종 · 11개');
  expect(truckSummary(estimate)).toBe('5톤 트럭 1대');
  expect(truckSummary(undefined)).toBe('-');
});

it('상세 유형을 한글로 한 번만 표시하고 같은 유형의 수량만 합친다', () => {
  const items = belongings({
    estimateId: 2,
    images: [{ imageId: 1, imageUrl: 'a', furnitureList: [
      { furnitureId: 1, label: 'BED', type: 'QUEEN_SIZE_BED', quantity: 1 },
      { furnitureId: 2, label: 'BED', type: '퀸 사이즈 침대', quantity: 2 },
      { furnitureId: 3, label: 'BED', type: 'KING_SIZE_BED', quantity: 1 },
      { furnitureId: 4, label: 'REFRIGERATOR', type: 'FOUR_DOOR_REFRIGERATOR', quantity: 1 },
      { furnitureId: 5, label: '소파', type: '가죽', quantity: 1 },
      { furnitureId: 6, label: 'CHAIR', type: 'NEW_CHAIR_TYPE', quantity: 1 },
    ] }],
  });
  expect(items).toEqual([
    { name: '퀸 사이즈 침대', quantity: 3 },
    { name: '킹 사이즈 침대', quantity: 1 },
    { name: '4도어 냉장고', quantity: 1 },
    { name: '소파 가죽', quantity: 1 },
    { name: '의자', quantity: 1 },
  ]);
});

it('예약 전에는 상세 주소 자리에 안내를 보여준다', () => {
  const location = { address: '서울 강남구 테헤란로', buildingType: 'OFFICETEL' as const, floor: 'FL_3', elevator: true, ladderTruck: 'REQUIRED' as const };
  const view = locationView(location, false);
  expect(view.detail).toBe('오피스텔 · 3층 · 상세 주소는 예약 뒤에 보여요');
  expect(view.facts.map(fact => fact.value)).toEqual(['있음', '확인 필요', '필요']);
  expect(locationView({ ...location, detailAddress: '3층 301호' }, true).detail).toBe('3층 301호');
});

it('업체 앱에 온 알림만 화면을 연다', () => {
  expect(pushDestination({ target: 'CUSTOMER', quoteRequestId: '3' })).toBeNull();
  expect(pushDestination(null)).toBeNull();
  expect(pushDestination({ target: 'PARTNER', type: 'CHAT_MESSAGE', roomId: '7' })).toEqual({ name: 'ChatRoom', params: { roomId: 7 } });
  expect(pushDestination({ target: 'PARTNER', type: 'PARTNER_APPROVED' })).toEqual({ name: 'Notifications' });
  expect(notificationDestination({ type: 'SETTLEMENT_PAID', quoteRequestId: 3 })).toEqual({ name: 'Settlements' });
  expect(notificationDestination({ type: 'QUOTE_SELECTED', quoteRequestId: 3 })).toEqual({ name: 'QuoteDetail', params: { quoteRequestId: 3 } });
});
