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
  availableDays: DayOfWeek[];
  closedDates: string[];
}

export interface PartnerApplicationRequest {
  companyName: string;
  representativeName: string;
  businessRegistrationNumber: string;
  businessAddress: string;
  contactPhone: string;
  introduction?: string;
  businessRegistrationImageUrl: string;
  movingScales: MovingScale[];
  serviceInfo: PartnerServiceInfo;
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
