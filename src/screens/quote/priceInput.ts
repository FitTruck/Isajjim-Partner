import { groupDigits } from '../../domain/format';
import { parsePrice } from '../../domain/quote';

export const priceText = (price: number | null): string => price == null ? '' : `${groupDigits(price)}원`;

/** 쉼표나 "원"만 지우면 숫자가 그대로라 지워지지 않는 것처럼 보인다. 그 앞의 숫자를 대신 지운다. */
export function editPrice(price: number | null, next: string): number | null {
  const shown = priceText(price);
  const edited = parsePrice(next);
  if (edited !== price || next.length >= shown.length) return edited;
  const at = [...shown].findIndex((letter, i) => letter !== next[i]);
  return parsePrice(shown.slice(0, at).replace(/\d(\D*)$/, '$1') + shown.slice(at + 1));
}
