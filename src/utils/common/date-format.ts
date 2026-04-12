import { getArabicPluralForm } from '@/utils/common/pluralize';

type DateInput = Date | string | number;
type SupportedDurationLocale = 'ar' | 'en';

const LOCALE_TAG_BY_LANGUAGE: Record<string, string> = {
  ar: 'ar-SA',
  en: 'en-US'
};

const SHORT_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'short',
  day: 'numeric'
};

function toDate(input: DateInput): Date {
  if (input instanceof Date) {
    return input;
  }

  return new Date(input);
}

function isValidDate(date: Date): boolean {
  return !Number.isNaN(date.getTime());
}

export function formatDateOnlyToISO(date: Date | null | undefined): string | undefined {
  if (!date) return undefined;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseDateOnlyStringToLocalDate(
  iso: string | null | undefined
): Date | null {
  if (!iso || typeof iso !== 'string') return null;
  const match = DATE_ONLY_REGEX.exec(iso.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function fallback(input: DateInput): string {
  return typeof input === 'string' ? input : '';
}

function getValidDate(input: DateInput): Date | null {
  const date = toDate(input);
  if (!isValidDate(date)) {
    return null;
  }

  return date;
}

function formatWithDateTimeFormat(
  locale: string,
  input: DateInput,
  options: Intl.DateTimeFormatOptions
): string {
  const date = getValidDate(input);
  if (!date) {
    return fallback(input);
  }

  const merged: Intl.DateTimeFormatOptions = isArabicLocale(locale)
    ? { ...options, numberingSystem: 'latn' }
    : options;

  return new Intl.DateTimeFormat(toLocaleTag(locale), merged).format(date);
}

function formatDatePartsDayFirst(
  locale: string,
  input: DateInput,
  options: Intl.DateTimeFormatOptions
): string {
  const date = getValidDate(input);
  if (!date) {
    return fallback(input);
  }

  const tag = toLocaleTag(locale);
  const merged: Intl.DateTimeFormatOptions = {
    ...options,
    ...withLatinNumeralsIfArabic(locale)
  };
  const formatter = new Intl.DateTimeFormat(tag, merged);
  const parts = formatter.formatToParts(date);
  const ordered = [
    parts.find((part) => part.type === 'day')?.value,
    parts.find((part) => part.type === 'month')?.value,
    parts.find((part) => part.type === 'year')?.value
  ].filter((part): part is string => Boolean(part));

  if (ordered.length === 3) {
    return ordered.join(' ');
  }

  return formatter.format(date);
}

/**
 * Maps an i18n language code to a BCP 47 locale tag suitable for Intl APIs.
 *
 * @example toLocaleTag('ar') => 'ar-SA'
 * @example toLocaleTag('en') => 'en-US'
 * @example toLocaleTag('ar-SA') => 'ar-SA'
 */
export function toLocaleTag(language: string): string {
  if (language.includes('-')) {
    return language;
  }

  return LOCALE_TAG_BY_LANGUAGE[language] ?? language;
}

export function isArabicLocale(locale: string): boolean {
  return toLocaleTag(locale).toLowerCase().startsWith('ar');
}

export function withLatinNumeralsIfArabic(
  locale: string
): Pick<Intl.DateTimeFormatOptions, 'numberingSystem'> | Record<string, never> {
  return isArabicLocale(locale) ? { numberingSystem: 'latn' } : {};
}

/**
 * Short date — e.g. "Jan 15, 2024" / "15 يناير 2024"
 */
export function formatDate(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, SHORT_DATE_OPTIONS);
}

/**
 * Long date — e.g. "January 15, 2024" / "15 يناير 2024"
 */
export function formatDateLong(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

export function formatDateLongDayFirst(
  locale: string,
  input: DateInput
): string {
  return formatDatePartsDayFirst(locale, input, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Numeric date — e.g. "01/15/2024" / "15/01/2024"
 */
export function formatDateNumeric(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
}

/**
 * Date + time — e.g. "Jan 15, 2024, 3:30 PM"
 */
export function formatDateTime(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
}

/**
 * Date (medium) + space + time (short), without the locale list separator between
 * date and time (e.g. omits Arabic "،" after the date).
 */
export function formatDateTimeSpaceSeparated(
  locale: string,
  input: DateInput
): string {
  const date = getValidDate(input);
  if (!date) {
    return fallback(input);
  }

  const tag = toLocaleTag(locale);
  const digitOpts = withLatinNumeralsIfArabic(locale);
  const datePart = new Intl.DateTimeFormat(tag, {
    dateStyle: 'medium',
    ...digitOpts
  }).format(date);
  const timePart = new Intl.DateTimeFormat(tag, {
    timeStyle: 'short',
    ...digitOpts
  }).format(date);

  return `${datePart} ${timePart}`;
}

export function formatDateTimeSpaceSeparatedDayFirst(
  locale: string,
  input: DateInput
): string {
  const date = getValidDate(input);
  if (!date) {
    return fallback(input);
  }

  const tag = toLocaleTag(locale);
  const digitOpts = withLatinNumeralsIfArabic(locale);
  const datePart = formatDatePartsDayFirst(locale, date, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
  const timePart = new Intl.DateTimeFormat(tag, {
    timeStyle: 'short',
    ...digitOpts
  }).format(date);

  return `${datePart} ${timePart}`;
}

/**
 * Compact date + time — e.g. "Jan 15, 3:30 PM" (no year)
 */
export function formatDateTimeCompact(
  locale: string,
  input: DateInput
): string {
  return formatWithDateTimeFormat(locale, input, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

/**
 * Time only — e.g. "3:30 PM" / "3:30 م"
 */
export function formatTime(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

/**
 * Month + year — e.g. "January 2024" / "يناير 2024"
 */
export function formatMonthYear(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    year: 'numeric',
    month: 'long'
  });
}

/**
 * Short month name — e.g. "Jan" / "يناير"
 */
export function formatMonthShort(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    month: 'short'
  });
}

/**
 * Day + short month — e.g. "Jan 15" / "15 يناير"
 */
export function formatDayMonth(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Full weekday name — e.g. "Monday" / "الاثنين"
 */
export function formatWeekday(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    weekday: 'long'
  });
}

/**
 * Short weekday name — e.g. "Mon" / "الاثنين"
 */
export function formatWeekdayShort(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    weekday: 'short'
  });
}

/**
 * Weekday + day + long month — e.g. "Monday, January 15"
 */
export function formatWeekdayDateLong(
  locale: string,
  input: DateInput
): string {
  return formatWithDateTimeFormat(locale, input, {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Relative date — e.g. "2 hours ago" / "منذ ساعتين"
 */
export function formatRelativeDate(locale: string, input: DateInput): string {
  const date = getValidDate(input);
  if (!date) {
    return fallback(input);
  }

  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const rtf = new Intl.RelativeTimeFormat(toLocaleTag(locale), {
    numeric: 'auto',
    ...withLatinNumeralsIfArabic(locale)
  });

  if (Math.abs(diffDays) < 1) {
    const diffHours = Math.round(diffMs / (1000 * 60 * 60));
    if (Math.abs(diffHours) < 1) {
      const diffMinutes = Math.round(diffMs / (1000 * 60));

      return rtf.format(diffMinutes, 'minute');
    }

    return rtf.format(diffHours, 'hour');
  }

  if (Math.abs(diffDays) < 7) {
    return rtf.format(diffDays, 'day');
  }

  if (Math.abs(diffDays) < 30) {
    const diffWeeks = Math.round(diffDays / 7);

    return rtf.format(diffWeeks, 'week');
  }

  if (Math.abs(diffDays) < 365) {
    const diffMonths = Math.round(diffDays / 30);

    return rtf.format(diffMonths, 'month');
  }

  const diffYears = Math.round(diffDays / 365);

  return rtf.format(diffYears, 'year');
}

/**
 * Date range — e.g. "Jan 15 – Jan 20, 2024"
 */
export function formatDateRange(
  locale: string,
  start: DateInput,
  end: DateInput
): string {
  const startDate = getValidDate(start);
  const endDate = getValidDate(end);
  if (!startDate || !endDate) {
    return '';
  }

  const formatter = new Intl.DateTimeFormat(toLocaleTag(locale), {
    ...SHORT_DATE_OPTIONS,
    ...withLatinNumeralsIfArabic(locale)
  });

  return formatter.formatRange(startDate, endDate);
}

/**
 * Format a number with locale-appropriate grouping — e.g. "1,234"
 */
export function formatNumber(locale: string, value: number): string {
  return new Intl.NumberFormat(toLocaleTag(locale), {
    ...withLatinNumeralsIfArabic(locale)
  }).format(value);
}

function formatArabicDurationPart(
  value: number,
  singularLabel: string,
  dualLabel: string,
  fewLabel: string
): string {
  const form = getArabicPluralForm(value);

  if (form === 'one') {
    return singularLabel;
  }

  if (form === 'two') {
    return dualLabel;
  }

  if (form === 'few') {
    return `${value} ${fewLabel}`;
  }

  return `${value} ${singularLabel}`;
}

function formatEnglishDurationPart(
  value: number,
  singularLabel: string,
  pluralLabel: string
): string {
  if (value === 1) {
    return `${value} ${singularLabel}`;
  }

  return `${value} ${pluralLabel}`;
}

export function formatDurationHumanReadable(
  totalMinutes: number,
  locale: SupportedDurationLocale
): string {
  if (
    totalMinutes === 0 ||
    totalMinutes === undefined ||
    Number.isNaN(totalMinutes)
  ) {
    return '';
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (locale === 'ar') {
    const parts: string[] = [];
    if (hours > 0) {
      parts.push(formatArabicDurationPart(hours, 'ساعة', 'ساعتان', 'ساعات'));
    }

    if (minutes === 30 && hours > 0) {
      parts.push('نصف');
    } else if (minutes > 0) {
      parts.push(
        formatArabicDurationPart(minutes, 'دقيقة', 'دقيقتان', 'دقائق')
      );
    }

    return parts.join(' و');
  }

  const parts: string[] = [];
  if (hours > 0) {
    parts.push(formatEnglishDurationPart(hours, 'hour', 'hours'));
  }

  if (minutes > 0) {
    parts.push(formatEnglishDurationPart(minutes, 'minute', 'minutes'));
  }

  return parts.join(' and ');
}
