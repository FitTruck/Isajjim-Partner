import { expect, it } from '@jest/globals';
import { editPrice, priceText } from '../priceInput';

it('금액에 쉼표와 원을 붙인다', () => {
  expect(priceText(1150000)).toBe('1,150,000원');
  expect(priceText(null)).toBe('');
});

it.each<[string, number | null, string, number | null]>([
  ['처음 입력', null, '1', 1],
  ['뒤에 이어 쓰기', 1, '1원5', 15],
  ['가운데 지우기', 1150000, '1,10,000원', 110000],
  ['"원"을 지우면 마지막 숫자를 지운다', 1150000, '1,150,000', 115000],
  ['한 자리에서 "원"을 지우면 비운다', 5, '5', null],
  ['쉼표를 지우면 앞의 숫자를 지운다', 1150000, '1,150000원', 115000],
  ['맨 앞 쉼표를 지우면 맨 앞 숫자를 지운다', 1150000, '1150,000원', 150000],
  ['모두 지우기', 1150000, '', null],
  ['숫자가 아닌 글자는 무시한다', 1150000, '1,150,000원가', 1150000],
])('%s', (_, price, next, expected) => { expect(editPrice(price, next)).toBe(expected); });
