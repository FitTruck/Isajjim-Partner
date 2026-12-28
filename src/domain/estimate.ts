import type { BoxType, BuildingType, Estimate, LadderTruck, MoveLocation, TruckType } from '../types/quote';
import type { InfoRow } from './quote';
import { furnitureName } from './furnitureNames';

const TRUCKS: Record<TruckType, string> = {
  TRUCK_1_TON: '1톤 트럭', TRUCK_2_5_TON: '2.5톤 트럭', TRUCK_5_TON: '5톤 트럭',
};
const BOXES: Record<BoxType, string> = { BOX_5: '우체국 5호 박스', DAN_PLASTIC_BOX_5: '단프라 박스 5호' };
const BUILDINGS: Record<BuildingType, string> = {
  VILLA: '빌라', OFFICETEL: '오피스텔', HOUSE: '주택', APARTMENT: '아파트', COMMERCIAL: '상가',
};
const LADDERS: Record<LadderTruck, string> = { REQUIRED: '필요', NOT_REQUIRED: '필요 없음', NEED_CONFIRM: '확인 필요' };

export function truckSummary(estimate?: Estimate): string {
  const trucks = (estimate?.items ?? []).filter(item => item.category === 'TRUCK' && (item.quantity ?? 0) > 0);
  return trucks.map(item => `${TRUCKS[item.itemType as TruckType] ?? item.itemType} ${item.quantity}대`).join(' · ') || '-';
}

export interface Belonging { name: string; quantity: number }

export function belongings(estimate?: Estimate): Belonging[] {
  const furniture = (estimate?.images ?? []).flatMap(image => image.furnitureList ?? [])
    .map(({ label, type, quantity }) => ({
      name: furnitureName(label, type), quantity: quantity ?? 0,
    }));
  const boxes = (estimate?.items ?? []).filter(item => item.category === 'BOX')
    .map(item => ({ name: BOXES[item.itemType as BoxType] ?? item.itemType, quantity: item.quantity ?? 0 }));
  const totals = new Map<string, number>();
  for (const { name, quantity } of [...furniture, ...boxes]) {
    if (quantity > 0) totals.set(name, (totals.get(name) ?? 0) + quantity);
  }
  return [...totals].map(([name, quantity]) => ({ name, quantity }));
}

export function belongingsSummary(items: Belonging[]): string {
  return `${items.length}종 · ${items.reduce((sum, item) => sum + item.quantity, 0)}개`;
}

function floorLabel(floor?: string): string {
  if (!floor) return '';
  if (floor === 'SEMI_BASEMENT') return '반지하';
  if (floor === 'FL_30_OR_MORE') return '30층 이상';
  const number = /^FL_(\d+)$/.exec(floor)?.[1];
  return number ? `${number}층` : '';
}

export interface LocationView { address: string; detail: string; facts: InfoRow[] }

const yesNo = (value: boolean | undefined, yes: string, no: string) => value == null ? '확인 필요' : value ? yes : no;

/** 서버는 예약된 동안에만 번지와 상세 주소를 준다. */
export function locationView(location: MoveLocation, reserved: boolean): LocationView {
  const building = [location.buildingType && BUILDINGS[location.buildingType], floorLabel(location.floor)].filter(Boolean);
  return {
    address: location.address ?? '-',
    detail: reserved
      ? location.detailAddress || building.join(' · ')
      : [...building, '상세 주소는 예약 뒤에 보여요'].join(' · '),
    facts: [
      { label: '엘리베이터', value: yesNo(location.elevator, '있음', '없음') },
      { label: '트럭 주차', value: yesNo(location.parking, '가능', '불가능') },
      { label: '사다리차', value: location.ladderTruck ? LADDERS[location.ladderTruck] : '확인 필요' },
    ],
  };
}
