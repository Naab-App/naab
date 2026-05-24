import { isValid, parse } from 'date-fns';

export type FlexibleParseResult =
  | { ok: true; changed: boolean }
  | { ok: false };

function buildValidDate(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month, day);

  return date.getFullYear() === year &&
    date.getMonth() === month &&
    date.getDate() === day
    ? date
    : null;
}

const to12Hour = (hours: number) => hours % 12 || 12;
const pad2 = (n: number) => n.toString().padStart(2, '0');

export function formatReadableDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatReadableTime(hours: number, minutes: number): string {
  const ampm = hours >= 12 ? 'PM' : 'AM';

  return `${to12Hour(hours)}:${pad2(minutes)} ${ampm}`;
}

const DATE_FORMATS = [
  'MMM d',
  'MMM d yyyy',
  'MMM d, yyyy',
  'd MMM',
  'd MMM yyyy',
  'MMMM d',
  'MMMM d yyyy',
  'MMMM d, yyyy',
  'd MMMM',
  'd MMMM yyyy',
  'M/d',
  'M/d/yyyy',
  'd/M',
  'd/M/yyyy',
  'MM/dd',
  'MM/dd/yyyy',
  'dd/MM',
  'dd/MM/yyyy',
  'M-d',
  'M-d-yyyy',
  'd-M',
  'd-M-yyyy',
  'MM-dd',
  'MM-dd-yyyy',
  'dd-MM',
  'dd-MM-yyyy',
  'd',
  'dd'
] as const;

const ARABIC_INDIC = '٠١٢٣٤٥٦٧٨٩';
const EASTERN_ARABIC_INDIC = '۰۱۲۳۴۵۶۷۸۹';

const MONTH_ALIASES = [
  ['january', 'jan', 'يناير', 'كانون الثاني'],
  ['february', 'feb', 'فبراير', 'شباط'],
  ['march', 'mar', 'مارس', 'اذار'],
  ['april', 'apr', 'ابريل', 'نيسان'],
  ['may', 'مايو', 'ايار'],
  ['june', 'jun', 'يونيو', 'حزيران'],
  ['july', 'jul', 'يوليو', 'تموز'],
  ['august', 'aug', 'اغسطس', 'اب'],
  ['september', 'sep', 'sept', 'سبتمبر', 'ايلول'],
  ['october', 'oct', 'اكتوبر', 'تشرين الاول'],
  ['november', 'nov', 'نوفمبر', 'تشرين الثاني'],
  ['december', 'dec', 'ديسمبر', 'كانون الاول']
] as const;

const NORMALIZED_MONTH_ALIASES = MONTH_ALIASES.map((aliases) =>
  aliases.map(normalizeMonthInput)
);

function toLatinDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(EASTERN_ARABIC_INDIC.indexOf(d)));
}

function normalizeMonthInput(input: string): string {
  return toLatinDigits(input)
    .toLowerCase()
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[.,،]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveMonthIndex(input: string): number | null {
  const normalized = normalizeMonthInput(input);
  if (!normalized) return null;
  const exact = NORMALIZED_MONTH_ALIASES.findIndex((aliases) =>
    aliases.includes(normalized)
  );
  if (exact >= 0) return exact;
  if (normalized.length < 2) return null;
  let match: number | null = null;
  for (const [index, aliases] of NORMALIZED_MONTH_ALIASES.entries()) {
    if (!aliases.some((alias) => alias.startsWith(normalized))) continue;
    if (match !== null) return null;
    match = index;
  }

  return match;
}

function parseMonthNameDayInput(input: string, year: number): Date | null {
  const normalized = normalizeMonthInput(input);
  const dayFirst = normalized.match(/^(\d{1,2})\s+(.+)$/);
  if (dayFirst) {
    const month = resolveMonthIndex(dayFirst[2]);
    if (month !== null)
      return buildValidDate(year, month, parseInt(dayFirst[1], 10));
  }
  const monthFirst = normalized.match(/^(.+)\s+(\d{1,2})$/);
  if (monthFirst) {
    const month = resolveMonthIndex(monthFirst[1]);
    if (month !== null)
      return buildValidDate(year, month, parseInt(monthFirst[2], 10));
  }

  return null;
}

export function parseFlexibleDate(
  input: string,
  referenceDate: Date
): Date | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const normalizedDigits = toLatinDigits(trimmed);
  const currentYear = new Date().getFullYear();
  if (/^\d{1,2}$/.test(normalizedDigits)) {
    const day = parseInt(normalizedDigits, 10);
    if (day >= 1 && day <= 31) {
      const result = new Date(currentYear, referenceDate.getMonth(), 1);
      result.setDate(
        Math.min(day, new Date(currentYear, result.getMonth() + 1, 0).getDate())
      );

      return result;
    }
  }
  const monthNameDate = parseMonthNameDayInput(trimmed, currentYear);
  if (monthNameDate) return monthNameDate;
  for (const format of DATE_FORMATS) {
    try {
      const parsed = parse(normalizedDigits, format, referenceDate);
      if (!isValid(parsed)) continue;
      const result = new Date(currentYear, parsed.getMonth(), parsed.getDate());
      if (format.includes('yyyy')) result.setFullYear(parsed.getFullYear());

      return result;
    } catch {
      continue;
    }
  }

  return null;
}

function parseCompactDigits(numStr: string) {
  return numStr.length === 3
    ? { hours: parseInt(numStr[0], 10), minutes: parseInt(numStr.slice(1), 10) }
    : {
        hours: parseInt(numStr.slice(0, 2), 10),
        minutes: parseInt(numStr.slice(2), 10)
      };
}

function finalizeFlexibleTime(
  hours: number,
  minutes: number,
  period?: string
): { hours: number; minutes: number } | null {
  if (minutes < 0 || minutes > 59 || hours < 0 || hours > 23) return null;
  if (period) {
    if (hours > 12) return null;
    const isPM = period.startsWith('p');
    hours = hours === 12 ? (isPM ? 12 : 0) : isPM ? hours + 12 : hours;
  } else if (hours <= 12) {
    hours = hours === 12 ? 0 : hours;
  }

  return { hours, minutes };
}

function parseFlexibleTimeParts(
  trimmed: string
): { hours: number; minutes: number; period?: string } | null {
  const hm = trimmed.match(/^(\d{1,2})[:.](\d{2})\s*(am|pm|a|p)?$/i);
  if (hm)
    return {
      hours: parseInt(hm[1], 10),
      minutes: parseInt(hm[2], 10),
      period: hm[3]
    };
  const compactPeriod = trimmed.match(/^(\d{3,4})\s*(am|pm|a|p)$/i);
  if (compactPeriod) {
    const { hours, minutes } = parseCompactDigits(compactPeriod[1]);

    return { hours, minutes, period: compactPeriod[2] };
  }
  const hourPeriod = trimmed.match(/^(\d{1,2})\s*(am|pm|a|p)$/i);
  if (hourPeriod)
    return {
      hours: parseInt(hourPeriod[1], 10),
      minutes: 0,
      period: hourPeriod[2]
    };
  const compact = trimmed.match(/^(\d{3,4})$/);
  if (compact) {
    const { hours, minutes } = parseCompactDigits(compact[1]);

    return { hours, minutes };
  }
  const hourOnly = trimmed.match(/^(\d{1,2})$/);
  if (hourOnly) return { hours: parseInt(hourOnly[1], 10), minutes: 0 };

  return null;
}

export function parseFlexibleTime(
  input: string
): { hours: number; minutes: number } | null {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return null;
  const parts = parseFlexibleTimeParts(trimmed);
  if (!parts) return null;

  return finalizeFlexibleTime(parts.hours, parts.minutes, parts.period);
}
