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

export function formatDate(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) {
    return typeof input === 'string' ? input : '';
  }
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(date);
}

export function formatDateLong(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) {
    return typeof input === 'string' ? input : '';
  }
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(date);
}

export function formatDateTime(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) {
    return typeof input === 'string' ? input : '';
  }
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

export function formatTime(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) {
    return typeof input === 'string' ? input : '';
  }
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(date);
}

export function formatMonthYear(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) {
    return typeof input === 'string' ? input : '';
  }
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'long'
  }).format(date);
}

export function formatMonthShort(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) {
    return typeof input === 'string' ? input : '';
  }
  return new Intl.DateTimeFormat(locale, {
    month: 'short'
  }).format(date);
}

export function formatDayMonth(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) {
    return typeof input === 'string' ? input : '';
  }
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric'
  }).format(date);
}

export function formatWeekday(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) {
    return typeof input === 'string' ? input : '';
  }
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long'
  }).format(date);
}

export function formatWeekdayShort(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) {
    return typeof input === 'string' ? input : '';
  }
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short'
  }).format(date);
}

export function formatRelativeDate(locale: string, input: DateInput): string {
  const date = toDate(input);
  if (!isValidDate(date)) {
    return typeof input === 'string' ? input : '';
  }

  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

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

  const formatter = new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return formatter.formatRange(startDate, endDate);
}

export function formatNumber(locale: string, value: number): string {
  return new Intl.NumberFormat(locale).format(value);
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
