import { describe, expect, it } from '@jest/globals';
import { selectableDates } from '../../../domain/partner';
import { monthsOf, monthTitle, weeksOf } from '../calendar';

describe('monthsOf', () => {
  it('고를 수 있는 날이 있는 달을 순서대로 한 번씩 돌려준다', () => {
    expect(monthsOf(['2026-12-30', '2026-12-31', '2027-01-01'])).toEqual(['2026-12', '2027-01']);
    const months = monthsOf(selectableDates(Date.parse('2026-12-28T12:00:00+09:00')));
    expect([months[0], months.at(-1), months.length]).toEqual(['2026-12', '2027-12', 13]);
  });
});

describe('weeksOf', () => {
  it('1일을 요일에 맞는 칸에 놓고 모자란 칸을 비운다', () => {
    const weeks = weeksOf('2026-12');
    expect(weeks[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
    expect(weeks.at(-1)).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null]);
  });

  it('윤년 2월의 날을 모두 담는다', () => {
    expect(weeksOf('2028-02').flat().filter(Boolean)).toHaveLength(29);
  });
});

it('달 이름에서 앞의 0을 뺀다', () => {
  expect(monthTitle('2027-01')).toBe('2027년 1월');
});
