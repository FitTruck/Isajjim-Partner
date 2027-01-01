import type {
  DayOfWeek, MovingScale, PartnerApplicationRequest, PartnerProfile, PartnerServiceInfo, PartnerServiceInfoRequest, Region,
} from '../types/partner';
import { formatDay, parseDay, today, toIsoDate } from './format';
import { SCALE_LABELS, type InfoRow } from './quote';

export const REGIONS: { value: Region; label: string }[] = [
  { value: 'SEOUL', label: '서울' }, { value: 'GYEONGGI', label: '경기' }, { value: 'INCHEON', label: '인천' },
  { value: 'GANGWON', label: '강원' }, { value: 'CHUNGBUK', label: '충북' }, { value: 'CHUNGNAM', label: '충남' },
  { value: 'DAEJEON', label: '대전' }, { value: 'SEJONG', label: '세종' }, { value: 'JEONBUK', label: '전북' },
  { value: 'JEONNAM', label: '전남' }, { value: 'GWANGJU', label: '광주' }, { value: 'GYEONGBUK', label: '경북' },
  { value: 'GYEONGNAM', label: '경남' }, { value: 'DAEGU', label: '대구' }, { value: 'BUSAN', label: '부산' },
  { value: 'ULSAN', label: '울산' }, { value: 'JEJU', label: '제주' },
];

export const DAYS: { value: DayOfWeek; label: string }[] = [
  { value: 'MONDAY', label: '월' }, { value: 'TUESDAY', label: '화' }, { value: 'WEDNESDAY', label: '수' },
  { value: 'THURSDAY', label: '목' }, { value: 'FRIDAY', label: '금' }, { value: 'SATURDAY', label: '토' },
  { value: 'SUNDAY', label: '일' },
];

export type TruckField = 'oneTonTruckCount' | 'twoPointFiveTonTruckCount' | 'fiveTonTruckCount';
export const TRUCKS: { field: TruckField; label: string; short: string }[] = [
  { field: 'oneTonTruckCount', label: '1톤 트럭', short: '1톤' },
  { field: 'twoPointFiveTonTruckCount', label: '2.5톤 트럭', short: '2.5톤' },
  { field: 'fiveTonTruckCount', label: '5톤 트럭', short: '5톤' },
];
export const MAX_TRUCKS = 1000;
const MAX_CLOSED_DATES = 366;

export const EMPTY_SERVICE_INFO: PartnerServiceInfo = {
  regions: [], oneTonTruckCount: 0, twoPointFiveTonTruckCount: 0, fiveTonTruckCount: 0,
  availableDays: DAYS.map(({ value }) => value), closedDates: [],
};

export function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter(item => item !== value) : [...values, value];
}

const labelsOf = <T,>(options: { value: T; label: string }[], values: T[]) =>
  options.filter(option => values.includes(option.value)).map(option => option.label).join(' · ') || '-';

export const scaleSummary = (scales: MovingScale[]) =>
  (['SMALL', 'FAMILY'] as const).filter(scale => scales.includes(scale)).map(scale => SCALE_LABELS[scale]).join(' · ') || '-';

export function movingScaleChange(saved: MovingScale[], selected: MovingScale[]) {
  if (!selected.length) return 'empty';
  if (selected.includes('FAMILY') && !saved.includes('FAMILY')) return 'requiresReview';
  if (saved.includes('FAMILY') && !selected.includes('FAMILY')) return 'removeFamily';
  if (saved.includes('SMALL') === selected.includes('SMALL')) return 'unchanged';
  return 'save';
}

export const truckCountSummary = (info: PartnerServiceInfo) =>
  TRUCKS.filter(({ field }) => info[field] > 0).map(({ field, short }) => `${short} ${info[field]}대`).join(' · ');

/** 매주 쉬는 요일. 서버에는 이사하는 요일로 저장한다. */
export const weeklyDaysOff = ({ availableDays }: Pick<PartnerServiceInfo, 'availableDays'>): DayOfWeek[] =>
  DAYS.map(({ value }) => value).filter(day => !availableDays.includes(day));

export const isWeeklyDayOff = (info: PartnerServiceInfo, date: string): boolean =>
  // 1970-01-01은 목요일이고 DAYS는 월요일부터 시작한다.
  weeklyDaysOff(info).includes(DAYS[(parseDay(date) + 3) % 7].value);

export function upcomingClosedDates({ closedDates }: PartnerServiceInfo, now = Date.now()): string[] {
  return closedDates.filter(date => parseDay(date) >= today(now)).sort();
}

export const closedDateSummary = (dates: string[]) => dates.map(date => formatDay(parseDay(date))).join(' · ');

/** 오늘부터 1년 안에서 고를 수 있는 임시 휴무일. */
/** 오늘은 이미 이사를 마쳤을 수 있어 내일부터 고른다. */
export function selectableDates(now = Date.now()): string[] {
  return Array.from({ length: MAX_CLOSED_DATES }, (_, i) => toIsoDate(today(now) + 1 + i));
}

export function serviceRows(profile: Pick<PartnerProfile, 'movingScales' | 'serviceInfo'>): InfoRow[] {
  const info = profile.serviceInfo ?? EMPTY_SERVICE_INFO;
  return [
    { label: '이사 규모', value: scaleSummary(profile.movingScales) },
    { label: '활동 지역', value: labelsOf(REGIONS, info.regions) },
    { label: '보유 트럭', value: truckCountSummary(info) || '-' },
    { label: '매주 쉬는 요일', value: labelsOf(DAYS, weeklyDaysOff(info)) },
  ];
}

export function applicationRows(profile: PartnerProfile): InfoRow[] {
  return [
    { label: '업체명', value: profile.companyName },
    { label: '대표자명', value: profile.representativeName },
    { label: '사업자등록번호', value: profile.businessRegistrationNumber },
    ...serviceRows(profile),
  ];
}

/** 임시 휴무일은 다른 화면에서 바꾸므로 보내지 않는다. */
export const toServiceInfoRequest = (
  { regions, oneTonTruckCount, twoPointFiveTonTruckCount, fiveTonTruckCount, availableDays }: PartnerServiceInfo,
): PartnerServiceInfoRequest => ({ regions, oneTonTruckCount, twoPointFiveTonTruckCount, fiveTonTruckCount, availableDays });

export function serviceInfoError(info: PartnerServiceInfo): string | null {
  if (!info.regions.length) return '활동 지역을 골라 주세요';
  if (TRUCKS.every(({ field }) => info[field] === 0)) return '보유 트럭을 한 대 이상 입력해 주세요';
  if (!info.availableDays.length) return '이사하는 요일이 하루는 있어야 해요';
  return null;
}

export interface ApplicationForm {
  companyName: string;
  representativeName: string;
  businessRegistrationNumber: string;
  businessAddress: string;
  contactPhone: string;
  introduction: string;
  businessRegistrationImageUrl: string;
  movingScales: MovingScale[];
  serviceInfo: PartnerServiceInfo;
}

export const EMPTY_APPLICATION: ApplicationForm = {
  companyName: '', representativeName: '', businessRegistrationNumber: '', businessAddress: '', contactPhone: '',
  introduction: '', businessRegistrationImageUrl: '', movingScales: [], serviceInfo: EMPTY_SERVICE_INFO,
};

export function toForm(profile: PartnerProfile): ApplicationForm {
  return {
    companyName: profile.companyName,
    representativeName: profile.representativeName,
    businessRegistrationNumber: profile.businessRegistrationNumber,
    businessAddress: profile.businessAddress,
    contactPhone: profile.contactPhone,
    introduction: profile.introduction ?? '',
    businessRegistrationImageUrl: profile.businessRegistrationImageUrl,
    movingScales: profile.movingScales,
    serviceInfo: profile.serviceInfo ?? EMPTY_SERVICE_INFO,
  };
}

export function formatBusinessNumber(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 10);
  return [digits.slice(0, 3), digits.slice(3, 5), digits.slice(5)].filter(Boolean).join('-');
}

export function formatPhone(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 12);
  const area = digits.startsWith('02') ? 2 : 3;
  if (digits.length <= area) return digits;
  const rest = digits.slice(area);
  if (rest.length <= 4) return `${digits.slice(0, area)}-${rest}`;
  const middle = rest.length > 7 ? 4 : 3;
  return `${digits.slice(0, area)}-${rest.slice(0, middle)}-${rest.slice(middle)}`;
}

const REQUIRED_TEXT = [
  ['companyName', '업체명을 입력해 주세요'], ['representativeName', '대표자명을 입력해 주세요'],
  ['businessAddress', '사업장 주소를 입력해 주세요'], ['contactPhone', '연락처를 입력해 주세요'],
] as const;

export function applicationError(form: ApplicationForm): string | null {
  if (!form.movingScales.length) return '진행 가능한 이사 규모를 골라 주세요';
  const missing = REQUIRED_TEXT.find(([field]) => !form[field].trim());
  if (missing) return missing[1];
  if (!/^\d{3}-\d{2}-\d{5}$/.test(form.businessRegistrationNumber)) return '사업자등록번호 10자리를 입력해 주세요';
  if (!form.businessRegistrationImageUrl) return '사업자등록증 사진을 올려 주세요';
  return serviceInfoError(form.serviceInfo);
}

export function toApplicationRequest(form: ApplicationForm): PartnerApplicationRequest {
  return {
    ...form,
    companyName: form.companyName.trim(),
    representativeName: form.representativeName.trim(),
    businessAddress: form.businessAddress.trim(),
    contactPhone: form.contactPhone.trim(),
    introduction: form.introduction.trim() || undefined,
    serviceInfo: toServiceInfoRequest(form.serviceInfo),
  };
}
