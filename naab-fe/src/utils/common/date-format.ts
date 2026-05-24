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
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const formatterCache = new Map<string, Intl.DateTimeFormat>();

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
): Partial<Pick<Intl.DateTimeFormatOptions, 'numberingSystem'>> {
  return isArabicLocale(locale) ? { numberingSystem: 'latn' } : {};
}

function getDateTimeFormatter(
  locale: string,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormat {
  const cacheKey = `${locale}|${JSON.stringify(options)}`;
  const cached = formatterCache.get(cacheKey);
  if (cached) return cached;

  if (formatterCache.size >= MAX_FORMATTER_CACHE_SIZE) {
    formatterCache.clear();
  }

  const formatter = new Intl.DateTimeFormat(locale, options);
  formatterCache.set(cacheKey, formatter);

  return formatter;
}

function fallback(input: DateInput): string {
  return typeof input === 'string' ? input : '';
}

function getValidDate(input: DateInput): Date | null {
  const date = input instanceof Date ? input : new Date(input);

  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDayFirstFromParts(
  formatter: Intl.DateTimeFormat,
  date: Date
): string {
  let day: string | undefined;
  let month: string | undefined;
  let year: string | undefined;

  for (const part of formatter.formatToParts(date)) {
    if (part.type === 'day') day = part.value;
    else if (part.type === 'month') month = part.value;
    else if (part.type === 'year') year = part.value;
  }

  return day && month && year
    ? `${day} ${month} ${year}`
    : formatter.format(date);
}

function formatWithDateTimeFormat(
  locale: string,
  input: DateInput,
  options: Intl.DateTimeFormatOptions
): string {
  const date = getValidDate(input);
  if (!date) return fallback(input);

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
  if (!date) return fallback(input);

  return formatDayFirstFromParts(
    getDateTimeFormatter(toLocaleTag(locale), {
      ...options,
      ...withLatinNumeralsIfArabic(locale)
    }),
    date
  );
}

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
  if (!date) return fallback(input);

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
  if (!totalMinutes || Number.isNaN(totalMinutes)) return '';

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const parts: string[] = [];

  if (hours > 0) {
    parts.push(t('common.humanReadableDuration.hours', { count: hours }));
  }

  if (minutes > 0) {
    const minuteLabel =
      minutes === 30 && hours > 0
        ? t('common.humanReadableDuration.half') ||
          t('common.humanReadableDuration.minutes', { count: minutes })
        : t('common.humanReadableDuration.minutes', { count: minutes });
    parts.push(minuteLabel);
  }

  return parts.join(t('common.humanReadableDuration.join'));
}
