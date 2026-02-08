type DateInput = Date | string | number;

function toDate(input: DateInput): Date {
  if (input instanceof Date) {
    return input;
  }
  return new Date(input);
}

function isValidDate(date: Date): boolean {
  return !Number.isNaN(date.getTime());
}

function fallback(input: DateInput): string {
  return typeof input === 'string' ? input : '';
}

/**
 * Maps an i18n language code to a BCP 47 locale tag suitable for Intl APIs.
 *
 * @example toLocaleTag('ar') => 'ar-SA'
 * @example toLocaleTag('en') => 'en-US'
 * @example toLocaleTag('ar-SA') => 'ar-SA'  // already valid, returned as-is
 */
export function toLocaleTag(language: string): string {
  if (language.includes('-')) return language;
  const map: Record<string, string> = {
    ar: 'ar-SA',
    en: 'en-US'
  };
  return map[language] ?? language;
}

/**
 * Short date — e.g. "Jan 15, 2024" / "١٥ يناير ٢٠٢٤"
 */
export function formatDate(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(date);
}

/**
 * Long date — e.g. "January 15, 2024" / "١٥ يناير ٢٠٢٤"
 */
export function formatDateLong(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(date);
}

/**
 * Numeric date — e.g. "01/15/2024" / "١٥/٠١/٢٠٢٤"
 */
export function formatDateNumeric(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
}

/**
 * Date + time — e.g. "Jan 15, 2024, 3:30 PM"
 */
export function formatDateTime(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

/**
 * Compact date + time — e.g. "Jan 15, 3:30 PM" (no year)
 */
export function formatDateTimeCompact(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(date);
}

/**
 * Time only — e.g. "3:30 PM" / "٣:٣٠ م"
 */
export function formatTime(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(date);
}

/**
 * Month + year — e.g. "January 2024" / "يناير ٢٠٢٤"
 */
export function formatMonthYear(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    year: 'numeric',
    month: 'long'
  }).format(date);
}

/**
 * Short month name — e.g. "Jan" / "يناير"
 */
export function formatMonthShort(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    month: 'short'
  }).format(date);
}

/**
 * Day + short month — e.g. "Jan 15" / "١٥ يناير"
 */
export function formatDayMonth(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    month: 'short',
    day: 'numeric'
  }).format(date);
}

/**
 * Full weekday name — e.g. "Monday" / "الاثنين"
 */
export function formatWeekday(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    weekday: 'long'
  }).format(date);
}

/**
 * Short weekday name — e.g. "Mon" / "الاثنين"
 */
export function formatWeekdayShort(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    weekday: 'short'
  }).format(date);
}

/**
 * Weekday + day + long month — e.g. "Monday, January 15"
 */
export function formatWeekdayDateLong(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);
  return new Intl.DateTimeFormat(toLocaleTag(locale), {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  }).format(date);
}

/**
 * Relative date — e.g. "2 hours ago" / "منذ ساعتين"
 */
export function formatRelativeDate(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) return fallback(input);

  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  const rtf = new Intl.RelativeTimeFormat(toLocaleTag(locale), {
    numeric: 'auto'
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
  const startDate = toDate(start);
  const endDate = toDate(end);

  if (!isValidDate(startDate) || !isValidDate(endDate)) {
    return '';
  }

  const formatter = new Intl.DateTimeFormat(toLocaleTag(locale), {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return formatter.formatRange(startDate, endDate);
}

/**
 * Format a number with locale-appropriate grouping — e.g. "1,234"
 */
export function formatNumber(locale: string, value: number): string {
  return new Intl.NumberFormat(toLocaleTag(locale)).format(value);
}

function getArabicPluralForm(
  count: number
): 'zero' | 'one' | 'two' | 'few' | 'many' {
  if (count === 0) return 'zero';
  if (count === 1) return 'one';
  if (count === 2) return 'two';
  if (count >= 3 && count <= 10) return 'few';
  return 'many';
}

export function formatDurationHumanReadable(
  totalMinutes: number,
  locale: 'ar' | 'en'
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
      const form = getArabicPluralForm(hours);
      if (form === 'one') {
        parts.push('ساعة');
      } else if (form === 'two') {
        parts.push('ساعتان');
      } else if (form === 'few') {
        parts.push(`${hours} ساعات`);
      } else {
        parts.push(`${hours} ساعة`);
      }
    }

    if (minutes === 30 && hours > 0) {
      parts.push('نصف');
    } else if (minutes > 0) {
      const form = getArabicPluralForm(minutes);
      if (form === 'one') {
        parts.push('دقيقة');
      } else if (form === 'two') {
        parts.push('دقيقتان');
      } else if (form === 'few') {
        parts.push(`${minutes} دقائق`);
      } else {
        parts.push(`${minutes} دقيقة`);
      }
    }

    return parts.join(' و');
  }

  const parts: string[] = [];

  if (hours > 0) {
    parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
  }

  if (minutes > 0) {
    parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`);
  }

  return parts.join(' and ');
}
