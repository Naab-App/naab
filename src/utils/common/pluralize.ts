export type ArabicPluralForm =
  | 'zero'
  | 'one'
  | 'two'
  | 'few'
  | 'many'
  | 'other';

export function getArabicPluralForm(count: number): ArabicPluralForm {
  const absCount = Math.abs(count);

  if (absCount === 0) return 'zero';
  if (absCount === 1) return 'one';
  if (absCount === 2) return 'two';

  const mod100 = absCount % 100;
  if (mod100 >= 3 && mod100 <= 10) return 'few';

  if (mod100 >= 11 && mod100 <= 99) return 'many';

  return 'other';
}

export function getArabicPluralSuffix(count: number): `_${ArabicPluralForm}` {
  return `_${getArabicPluralForm(count)}`;
}
