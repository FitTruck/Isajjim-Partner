export type MovingScale = 'SMALL' | 'FAMILY';
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type Region =
  | 'SEOUL' | 'GYEONGGI' | 'INCHEON' | 'GANGWON' | 'CHUNGBUK' | 'CHUNGNAM' | 'DAEJEON' | 'SEJONG' | 'JEONBUK'
  | 'JEONNAM' | 'GWANGJU' | 'GYEONGBUK' | 'GYEONGNAM' | 'DAEGU' | 'BUSAN' | 'ULSAN' | 'JEJU';

export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export interface PartnerServiceInfo {
  regions: Region[];
  oneTonTruckCount: number;
  twoPointFiveTonTruckCount: number;
  fiveTonTruckCount: number;
  /** 이사하는 요일. 빠진 요일은 매주 쉰다. */
  availableDays: DayOfWeek[];
  /** 임시 휴무일. */
  closedDates: string[];
}

/** 임시 휴무일은 바꿀 때만 보낸다. 보내지 않으면 서버에 저장된 값이 남는다. */
export type PartnerServiceInfoRequest = Omit<PartnerServiceInfo, 'closedDates'> & { closedDates?: string[] };

export interface PartnerApplicationRequest {
  companyName: string;
  representativeName: string;
  businessRegistrationNumber: string;
  businessAddress: string;
  contactPhone: string;
  introduction?: string;
  businessRegistrationImageUrl: string;
  movingScales: MovingScale[];
  serviceInfo: PartnerServiceInfoRequest;
}

// 서버는 값이 null인 필드를 응답에서 뺀다. 그래서 비어 있을 수 있는 필드는 모두 선택 속성이다.
export interface PartnerProfile {
  id: number;
  userId: number;
  companyName: string;
  representativeName: string;
  businessRegistrationNumber: string;
  businessAddress: string;
  contactPhone: string;
  introduction?: string;
  businessRegistrationImageUrl: string;
  movingScales: MovingScale[];
  serviceInfo?: PartnerServiceInfo;
  approvalStatus: ApprovalStatus;
  rejectionReason?: string;
  createdDate: string;
}
