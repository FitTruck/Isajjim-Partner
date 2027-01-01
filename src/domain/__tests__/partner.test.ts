import { describe, expect, it } from '@jest/globals';
import {
  applicationError, EMPTY_APPLICATION, formatBusinessNumber, formatPhone, serviceInfoError, serviceRows, toApplicationRequest,
  closedDateSummary, isWeeklyDayOff, movingScaleChange, toggle, upcomingClosedDates, weeklyDaysOff, type ApplicationForm,
} from '../partner';
import { parseTime } from '../format';
import { accountError, settlementDate, totalPayout } from '../settlement';

const info = {
  regions: ['GYEONGGI', 'SEOUL'] as const, oneTonTruckCount: 2, twoPointFiveTonTruckCount: 0, fiveTonTruckCount: 1,
  availableDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'] as const, closedDates: ['2026-12-25', '2026-01-01', '2026-12-24'],
};
const serviceInfo = { ...info, regions: [...info.regions], availableDays: [...info.availableDays] };
const form: ApplicationForm = {
  ...EMPTY_APPLICATION, companyName: ' 한결익스프레스 ', representativeName: '김한결', businessRegistrationNumber: '123-45-67890',
  businessAddress: '서울 강남구', contactPhone: '010-1234-5678', businessRegistrationImageUrl: 'https://x/y.jpg',
  movingScales: ['SMALL'], serviceInfo,
};

describe('승인 업체의 이사 규모 변경', () => {
  it('이사 규모를 비우거나 순서만 달라지면 저장하지 않는다', () => {
    expect(movingScaleChange(['SMALL'], [])).toBe('empty');
    expect(movingScaleChange(['FAMILY', 'SMALL'], ['SMALL', 'FAMILY'])).toBe('unchanged');
  });

  it('소형 이사는 직접 추가하거나 제외할 수 있다', () => {
    expect(movingScaleChange([], ['SMALL'])).toBe('save');
    expect(movingScaleChange(['FAMILY'], ['SMALL', 'FAMILY'])).toBe('save');
    expect(movingScaleChange(['SMALL', 'FAMILY'], ['FAMILY'])).toBe('save');
  });

  it('가정 이사를 제외할 때는 확인을 받고 다시 추가하려면 관리자 승인이 필요하다', () => {
    expect(movingScaleChange(['FAMILY', 'SMALL'], ['SMALL'])).toBe('removeFamily');
    expect(movingScaleChange(['FAMILY'], ['SMALL'])).toBe('removeFamily');
    expect(movingScaleChange(['SMALL'], ['FAMILY', 'SMALL'])).toBe('requiresReview');
    expect(movingScaleChange([], ['FAMILY'])).toBe('requiresReview');
  });
});

describe('업체 신청', () => {
  it('빠진 항목을 알린다', () => {
    expect(applicationError(form)).toBeNull();
    expect(applicationError({ ...form, movingScales: [] })).toMatch('이사 규모');
    expect(applicationError({ ...form, companyName: ' ' })).toMatch('업체명');
    expect(applicationError({ ...form, businessRegistrationNumber: '123' })).toMatch('사업자등록번호');
    expect(applicationError({ ...form, businessRegistrationImageUrl: '' })).toMatch('사진');
    expect(serviceInfoError({ ...serviceInfo, oneTonTruckCount: 0, fiveTonTruckCount: 0 })).toMatch('트럭');
    expect(serviceInfoError({ ...serviceInfo, availableDays: [] })).toMatch('하루는');
  });

  it('보낼 값의 앞뒤 공백을 없애고 빈 소개는 뺀다', () => {
    const body = toApplicationRequest(form);
    expect(body.companyName).toBe('한결익스프레스');
    expect(body.introduction).toBeUndefined();
  });

  it('쉬는 요일은 보내고 임시 휴무일은 서버에 저장된 값이 남도록 보내지 않는다', () => {
    const { closedDates: _, ...sent } = serviceInfo;
    expect(toApplicationRequest({ ...form, serviceInfo }).serviceInfo).toStrictEqual(sent);
  });

  it('번호에 줄표를 넣는다', () => {
    expect(formatBusinessNumber('1234567890')).toBe('123-45-67890');
    expect(formatBusinessNumber('1234')).toBe('123-4');
    expect(formatPhone('01012345678')).toBe('010-1234-5678');
    expect(formatPhone('0212345678')).toBe('02-1234-5678');
    expect(formatPhone('021234567')).toBe('02-123-4567');
  });
});

it('영업 정보를 정해진 순서로 적는다', () => {
  expect(serviceRows({ movingScales: ['FAMILY', 'SMALL'], serviceInfo }).map(row => row.value)).toEqual([
    '소형 이사 · 가정 이사', '서울 · 경기', '1톤 2대 · 5톤 1대', '토 · 일',
  ]);
  expect(toggle(['a'], 'b')).toEqual(['a', 'b']);
  expect(toggle(['a', 'b'], 'a')).toEqual(['b']);
});

it('정산 금액과 날짜, 계좌를 확인한다', () => {
  const item = { settlementId: 1, quoteRequestId: 1, paidAmount: 950000, feeAmount: 47500, payoutAmount: 902500,
    status: 'PENDING' as const, dueDate: '2026-11-13' };
  expect(totalPayout([item, item])).toBe(1805000);
  expect(settlementDate(item)).toBe('11월 13일까지');
  expect(settlementDate({ ...item, status: 'PAID', paidOutAt: '2026-11-12T23:30:00' })).toBe('11월 12일');
  const account = { bankName: '국민은행', accountNumber: '12345678901234', holderName: '김한결' };
  expect(accountError(account)).toBeNull();
  expect(accountError({ ...account, accountNumber: '**********1234' })).toMatch('숫자');
});

describe('쉬는 날', () => {
  it('처음에는 매주 쉬는 요일이 없고, 고르면 이사하는 요일에서 빠진다', () => {
    const { serviceInfo: empty } = EMPTY_APPLICATION;
    expect(weeklyDaysOff(empty)).toEqual([]);
    expect(weeklyDaysOff({ availableDays: toggle(empty.availableDays, 'SUNDAY') })).toEqual(['SUNDAY']);
  });

  it('날짜가 쉬는 요일인지 가려낸다', () => {
    // 2027-01-01은 금요일이다.
    expect(['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'].map(date => isWeeklyDayOff(serviceInfo, date)))
      .toEqual([false, true, true, false]);
  });

  it('지난 임시 휴무일은 빼고 순서대로 적는다', () => {
    const dates = upcomingClosedDates(serviceInfo, parseTime('2026-11-11T10:00:00'));
    expect(closedDateSummary(dates)).toBe('12월 24일 · 12월 25일');
  });
});
