import type { DateInput } from '@/@types/common/utils/date-format';
import type { TFunction } from 'i18next';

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
  const date = input instanceof Date ? input : new Date(input);

  return Number.isNaN(date.getTime()) ? null : date;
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

  return getDateTimeFormatter(toLocaleTag(locale), {
    ...options,
    ...withLatinNumeralsIfArabic(locale)
  }).format(date);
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
  ].filter((part): part is string => !!part);

  if (ordered.length === 3) {
    return ordered.join(' ');
  }

  return formatter.format(date);
}

function toLocaleTag(language: string): string {
  return language.includes('-')
    ? language
    : (LOCALE_TAG_BY_LANGUAGE[language] ?? language);
}

export function isArabicLocale(locale: string): boolean {
  return toLocaleTag(locale).toLowerCase().startsWith('ar');
}

export function withLatinNumeralsIfArabic(
  locale: string
): Pick<Intl.DateTimeFormatOptions, 'numberingSystem'> | Record<string, never> {
  return isArabicLocale(locale) ? { numberingSystem: 'latn' } : {};
}

export function formatDate(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, SHORT_DATE_OPTIONS);
}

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

export function formatTime(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

export function formatDayMonth(locale: string, input: DateInput): string {
  return formatWithDateTimeFormat(locale, input, {
    month: 'short',
    day: 'numeric'
  });
}

export function formatDurationHumanReadable(
  totalMinutes: number,
  t: TFunction
): string {
  if (!totalMinutes || Number.isNaN(totalMinutes)) {
    return '';
  }

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];

  if (hours > 0) {
    parts.push(t('common.humanReadableDuration.hours', { count: hours }));
  }

  if (minutes === 30 && hours > 0) {
    const half = t('common.humanReadableDuration.half');
    if (half) {
      parts.push(half);
    } else {
      parts.push(
        t('common.humanReadableDuration.minutes', { count: minutes })
      );
    }
  } else if (minutes > 0) {
    parts.push(t('common.humanReadableDuration.minutes', { count: minutes }));
  }

  return parts.join(t('common.humanReadableDuration.join'));
}
