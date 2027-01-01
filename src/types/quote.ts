import type { MovingScale } from './partner';

export type QuoteStatus = 'RECEIVED' | 'SENT' | 'DECLINED' | 'SELECTED' | 'COMPLETED' | 'CLOSED' | 'CANCELED';

export interface QuoteRequest {
  quoteRequestId: number;
  status: QuoteStatus;
  movingDate: string;
  movingScale: MovingScale;
  startArea: string;
  endArea: string;
  expiresAt: string;
  canSendQuote: boolean;
  /** 같은 날 예약된 다른 이사가 있는지. 이전 서버는 보내지 않는다. */
  dayBooked?: boolean;
  /** 그날이 쉬는 날인지. 이전 서버는 보내지 않는다. */
  dayClosed?: boolean;
  /** 이 이사에 필요한 트럭이 부족한지. 이전 서버는 보내지 않는다. */
  shortOfTrucks?: boolean;
  customerId?: number;
  price?: number;
  message?: string;
  proposedPrice?: number;
  proposedReason?: string;
  /** 고객이 이사에 문제가 있다고 알린 시각. 관리자가 확인하는 동안 자동으로 완료되지 않는다. */
  issueReportedAt?: string;
  completedAt?: string;
  /** SYSTEM은 고객이 기한 안에 결제하지 않아 자동으로 취소된 것이다. */
  canceledBy?: 'CUSTOMER' | 'PARTNER' | 'ADMIN' | 'SYSTEM';
  cancelReason?: string;
  createdDate: string;
}

export interface PaymentSummary {
  paidAmount: number;
  unpaidAmount: number;
  refundAmount: number;
  confirming: boolean;
}

export type BuildingType = 'VILLA' | 'OFFICETEL' | 'HOUSE' | 'APARTMENT' | 'COMMERCIAL';
export type LadderTruck = 'REQUIRED' | 'NOT_REQUIRED' | 'NEED_CONFIRM';

export interface MoveLocation {
  address?: string;
  detailAddress?: string;
  buildingType?: BuildingType;
  floor?: string;
  elevator?: boolean;
  ladderTruck?: LadderTruck;
  parking?: boolean;
}

export interface Furniture {
  furnitureId: number;
  label?: string;
  type?: string;
  quantity?: number;
}

export interface EstimateImage {
  imageId: number;
  imageUrl: string;
  furnitureList?: Furniture[];
}

export type TruckType = 'TRUCK_1_TON' | 'TRUCK_2_5_TON' | 'TRUCK_5_TON';
export type BoxType = 'BOX_5' | 'DAN_PLASTIC_BOX_5';

export interface EstimateItem {
  category: 'TRUCK' | 'BOX';
  itemType: TruckType | BoxType;
  quantity?: number;
}

export interface Estimate {
  estimateId: number;
  startLocation?: MoveLocation;
  endLocation?: MoveLocation;
  images?: EstimateImage[];
  items?: EstimateItem[];
}

export interface QuoteDetail {
  request: QuoteRequest;
  customerName?: string;
  estimate?: Estimate;
  payment?: PaymentSummary;
}

export interface Page<T> {
  content: T[];
  last: boolean;
  totalElements: number;
}
