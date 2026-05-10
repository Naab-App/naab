import { isValid, parse } from 'date-fns';

export type FlexibleParseResult =
  | { ok: true; changed: boolean }
  | { ok: false };

export function parseDateInput(input: string): Date | null {
  const match = input.match(/^(\d{2})\s*\/\s*(\d{2})\s*\/\s*(\d{4})$/);
  if (!match) return null;

  const month = parseInt(match[1], 10) - 1;
  const day = parseInt(match[2], 10);
  const year = parseInt(match[3], 10);

  const date = new Date(year, month, day);
  if (
    date.getMonth() !== month ||
    date.getDate() !== day ||
    date.getFullYear() !== year
  ) {
    return null;
  }

  return date;
}

export function parseTimeInput(
  input: string
): { hours: number; minutes: number } | null {
  const match = input.match(/^(\d{2})\s*:\s*(\d{2})\s*(AM|PM|ص|م)$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3].toUpperCase();
  const isPM = period === 'PM' || period === 'م';

  if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) {
    return null;
  }

  if (isPM && hours !== 12) {
    hours += 12;
  } else if (!isPM && hours === 12) {
    hours = 0;
  }

  return { hours, minutes };
}

export function formatDateInput(date: Date): string {
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  const year = date.getFullYear();

  return `${month} / ${day} / ${year}`;
}

export function formatTimeInput(
  hours: number,
  minutes: number,
  locale?: string
): string {
  const displayHour = hours % 12 || 12;
  const isArabic = locale?.startsWith('ar');
  const ampm = hours >= 12 ? (isArabic ? 'م' : 'PM') : isArabic ? 'ص' : 'AM';

  return `${displayHour.toString().padStart(2, '0')} : ${minutes.toString().padStart(2, '0')} ${ampm}`;
}

export function formatReadableDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatReadableTime(hours: number, minutes: number): string {
  const displayHour = hours % 12 || 12;
  const ampm = hours >= 12 ? 'PM' : 'AM';

  return `${displayHour}:${minutes.toString().padStart(2, '0')} ${ampm}`;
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
];

const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const EASTERN_ARABIC_INDIC_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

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
];

function toLatinDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_INDIC_DIGITS.indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) =>
      String(EASTERN_ARABIC_INDIC_DIGITS.indexOf(digit))
    );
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

const NORMALIZED_MONTH_ALIASES = MONTH_ALIASES.map((aliases) =>
  aliases.map(normalizeMonthInput)
);

function resolveMonthIndex(input: string): number | null {
  const normalized = normalizeMonthInput(input);
  if (!normalized) return null;

  const exactIndex = NORMALIZED_MONTH_ALIASES.findIndex((aliases) =>
    aliases.includes(normalized)
  );
  if (exactIndex >= 0) return exactIndex;
  if (normalized.length < 2) return null;

  let matchingIndex: number | null = null;
  for (const [index, aliases] of NORMALIZED_MONTH_ALIASES.entries()) {
    if (!aliases.some((alias) => alias.startsWith(normalized))) {
      continue;
    }

    if (matchingIndex !== null && matchingIndex !== index) {
      return null;
    }
    matchingIndex = index;
  }

  return matchingIndex;
}

function buildValidDate(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function parseMonthNameDayInput(input: string, year: number): Date | null {
  const normalized = normalizeMonthInput(input);
  const dayFirstMatch = normalized.match(/^(\d{1,2})\s+(.+)$/);
  if (dayFirstMatch) {
    const day = parseInt(dayFirstMatch[1], 10);
    const month = resolveMonthIndex(dayFirstMatch[2]);
    if (month !== null) {
      return buildValidDate(year, month, day);
    }
  }

  const monthFirstMatch = normalized.match(/^(.+)\s+(\d{1,2})$/);
  if (monthFirstMatch) {
    const month = resolveMonthIndex(monthFirstMatch[1]);
    const day = parseInt(monthFirstMatch[2], 10);
    if (month !== null) {
      return buildValidDate(year, month, day);
    }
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
      const daysInMonth = new Date(
        currentYear,
        result.getMonth() + 1,
        0
      ).getDate();
      result.setDate(Math.min(day, daysInMonth));

      return result;
    }
  }

  const monthNameDate = parseMonthNameDayInput(trimmed, currentYear);
  if (monthNameDate) {
    return monthNameDate;
  }

  for (const format of DATE_FORMATS) {
    try {
      const parsed = parse(normalizedDigits, format, referenceDate);
      if (isValid(parsed)) {
        const resultDate = new Date(
          currentYear,
          parsed.getMonth(),
          parsed.getDate()
        );
        if (format.includes('yyyy')) {
          resultDate.setFullYear(parsed.getFullYear());
        }

        return resultDate;
      }
    } catch {
      continue;
    }
  }

  return null;
}

export function parseFlexibleMonthDayInYear(
  input: string,
  year: number,
  referenceMonthDate: Date
): Date | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const normalizedDigits = toLatinDigits(trimmed);
  const monthNameDate = parseMonthNameDayInput(trimmed, year);
  if (monthNameDate) {
    return monthNameDate;
  }

  for (const format of DATE_FORMATS) {
    try {
      const parsed = parse(normalizedDigits, format, referenceMonthDate);
      if (isValid(parsed)) {
        const useYear = format.includes('yyyy') ? parsed.getFullYear() : year;
        const result = new Date(useYear, parsed.getMonth(), parsed.getDate());
        if (
          result.getMonth() !== parsed.getMonth() ||
          result.getDate() !== parsed.getDate()
        ) {
          return null;
        }

        return result;
      }
    } catch {
      continue;
    }
  }

  if (/^\d{1,2}$/.test(normalizedDigits)) {
    const day = parseInt(normalizedDigits, 10);
    if (day >= 1 && day <= 31) {
      const ref = new Date(year, referenceMonthDate.getMonth(), 1);
      const daysInMonth = new Date(year, ref.getMonth() + 1, 0).getDate();
      ref.setDate(Math.min(day, daysInMonth));

      return ref;
    }
  }

  return null;
}

const TIME_PATTERNS = [
  /^(\d{1,2}):(\d{2})\s*(am|pm|a|p)?$/i,
  /^(\d{1,2})\.(\d{2})\s*(am|pm|a|p)?$/i,
  /^(\d{3,4})\s*(am|pm|a|p)$/i,
  /^(\d{1,2})\s*(am|pm|a|p)$/i,
  /^(\d{1,2}):(\d{2})$/,
  /^(\d{1,2})\.(\d{2})$/,
  /^(\d{3,4})$/,
  /^(\d{1,2})$/
];

export function parseFlexibleTime(
  input: string
): { hours: number; minutes: number } | null {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return null;

  for (const pattern of TIME_PATTERNS) {
    const match = trimmed.match(pattern);
    if (match) {
      let hours: number;
      let minutes = 0;
      let period: string | undefined;

      if (pattern === TIME_PATTERNS[2]) {
        const numStr = match[1];
        if (numStr.length === 3) {
          hours = parseInt(numStr[0], 10);
          minutes = parseInt(numStr.slice(1), 10);
        } else {
          hours = parseInt(numStr.slice(0, 2), 10);
          minutes = parseInt(numStr.slice(2), 10);
        }
        period = match[2];
      } else if (pattern === TIME_PATTERNS[6]) {
        const numStr = match[1];
        if (numStr.length === 3) {
          hours = parseInt(numStr[0], 10);
          minutes = parseInt(numStr.slice(1), 10);
        } else {
          hours = parseInt(numStr.slice(0, 2), 10);
          minutes = parseInt(numStr.slice(2), 10);
        }
      } else if (pattern === TIME_PATTERNS[3]) {
        hours = parseInt(match[1], 10);
        period = match[2];
      } else if (pattern === TIME_PATTERNS[7]) {
        hours = parseInt(match[1], 10);
      } else {
        hours = parseInt(match[1], 10);
        minutes = parseInt(match[2] || '0', 10);
        period = match[3];
      }

      if (minutes < 0 || minutes > 59) return null;
      if (hours < 0 || hours > 23) return null;
      if (hours > 12 && period) return null;

      if (period) {
        const isPM = period.startsWith('p');
        if (hours > 12) return null;
        if (hours === 12) {
          hours = isPM ? 12 : 0;
        } else {
          hours = isPM ? hours + 12 : hours;
        }
      } else {
        if (hours <= 12) {
          hours = hours === 12 ? 0 : hours;
        }
      }

      return { hours, minutes };
    }
  }

  return null;
}
