import { parseDay, toIsoDate } from '../../domain/format';

/** 'YYYY-MM'. */
export type Month = string;

export const monthsOf = (dates: string[]): Month[] => [...new Set(dates.map(date => date.slice(0, 7)))];

export function monthTitle(month: Month): string {
  const [year, number] = month.split('-').map(Number);
  return `${year}년 ${number}월`;
}

/** 일요일부터 시작하는 주. 이 달이 아닌 칸은 null. */
export function weeksOf(month: Month): (string | null)[][] {
  const first = parseDay(`${month}-01`);
  // 1970-01-01은 목요일이다.
  const cells: (string | null)[] = Array(((first + 4) % 7 + 7) % 7).fill(null);
  for (let day = first; toIsoDate(day).startsWith(month); day++) cells.push(toIsoDate(day));
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}
