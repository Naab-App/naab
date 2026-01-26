/**
 * Arabic Pluralization Utility
 *
 * Arabic has complex pluralization rules that differ from English:
 * - 0: zero form (صفر)
 * - 1: singular form (مفرد)
 * - 2: dual form (مثنى)
 * - 3-10: plural form (جمع قلة)
 * - 11+: plural form with singular noun (جمع كثرة)
 *
 * i18next handles this automatically when using the `count` option.
 * Translation keys should use suffixes: _zero, _one, _two, _few, _many, _other
 *
 * Example usage:
 * ```typescript
 * // In component:
 * t('sidebar.upgradeReminder.daysLeft', { count: trialDays })
 *
 * // In ar.json:
 * "daysLeft_zero": "انتهت فترتك التجريبية.",
 * "daysLeft_one": "لديك يوم واحد متبقٍ.",
 * "daysLeft_two": "لديك يومان متبقيان.",
 * "daysLeft_few": "لديك {{count}} أيام متبقية.",
 * "daysLeft_many": "لديك {{count}} يوماً متبقياً."
 *
 * // In en.json (English only needs _one and _other):
 * "daysLeft_one": "You have {{count}} day left.",
 * "daysLeft_other": "You have {{count}} days left."
 * ```
 */

export type ArabicPluralForm =
  | 'zero'
  | 'one'
  | 'two'
  | 'few'
  | 'many'
  | 'other';

/**
 * Get the Arabic plural form for a given count.
 * This follows the CLDR plural rules for Arabic.
 *
 * @param count - The number to get the plural form for
 * @returns The plural form suffix
 */
export function getArabicPluralForm(count: number): ArabicPluralForm {
  const absCount = Math.abs(count);

  if (absCount === 0) return 'zero';
  if (absCount === 1) return 'one';
  if (absCount === 2) return 'two';

  // For 3-10, use "few" (جمع قلة)
  const mod100 = absCount % 100;
  if (mod100 >= 3 && mod100 <= 10) return 'few';

  // For 11-99 (mod 100), use "many" (جمع كثرة)
  if (mod100 >= 11 && mod100 <= 99) return 'many';

  // For everything else (0, 100, 200, etc.), use "other"
  return 'other';
}

/**
 * Get the i18next plural suffix for Arabic.
 * Use this when you need to manually construct a translation key.
 *
 * @param count - The number to get the suffix for
 * @returns The suffix including the underscore (e.g., "_few")
 */
export function getArabicPluralSuffix(count: number): `_${ArabicPluralForm}` {
  return `_${getArabicPluralForm(count)}`;
}
