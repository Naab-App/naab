import type {
  DateInput,
  SupportedDurationLocale
} from '@/@types/common/utils/date-format';
import { getArabicPluralForm } from '@/utils/common/pluralize';

const LOCALE_TAG_BY_LANGUAGE: Record<string, string> = {
  ar: 'ar-SA',
  en: 'en-US'
};

const SHORT_DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: 'short',
  day: 'numeric'
};
const MAX_FORMATTER_CACHE_SIZE = 64;

const formatterCache = new Map<string, Intl.DateTimeFormat>();

function toDate(input: DateInput): Date {
  if (input instanceof Date) {
    return input;
  }

  return new Date(input);
}

function isValidDate(date: Date): boolean {
  return !Number.isNaN(date.getTime());
}

function getDateTimeFormatter(
  locale: string,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat {
  const cacheKey = `${locale}|${JSON.stringify(options)}`;
  const cachedFormatter = formatterCache.get(cacheKey);
  if (cachedFormatter) {
    return cachedFormatter;
  }

  if (formatterCache.size >= MAX_FORMATTER_CACHE_SIZE) {
    formatterCache.clear();
  }

  const formatter = new Intl.DateTimeFormat(locale, options);
  formatterCache.set(cacheKey, formatter);

  return formatter;
}

export function formatDateOnlyToISO(
  date: Date | null | undefined
): string | undefined {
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

  return getDateTimeFormatter(toLocaleTag(locale), merged).format(date);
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
  const formatter = getDateTimeFormatter(tag, merged);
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
 * Date + time — e.g. "Jan 15, 2024, 3:30 PM"
 */
export function formatDateTime(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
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
  const timePart = getDateTimeFormatter(tag, {
    timeStyle: 'short',
    ...digitOpts
  }).format(date);

  return `${datePart} ${timePart}`;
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
 * Day + short month — e.g. "Jan 15" / "15 يناير"
 */
export function formatDayMonth(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    month: 'short',
    day: 'numeric'
  });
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
