const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const DIGITS_ONLY_REGEX = /\D/g;

export const AGE_INPUT_SEGMENT_ORDER = ['day', 'month', 'year'] as const;

export const AGE_INPUT_SEGMENT_MAX_LENGTH = {
  day: 2,
  month: 2,
  year: 4
} as const;

const MAX_MONTH = 12;
const FALLBACK_DAYS_IN_MONTH = 31;
const MONTHS_WITH_30_DAYS = new Set([4, 6, 9, 11]);

export type AgeInputSegmentKey = (typeof AGE_INPUT_SEGMENT_ORDER)[number];

export interface AgeInputSegments {
  day: string;
  month: string;
  year: string;
}

export const EMPTY_AGE_INPUT_SEGMENTS: AgeInputSegments = {
  day: '',
  month: '',
  year: ''
};

export function parseIsoDateToAgeInputSegments(
  value: string | null | undefined
): AgeInputSegments {
  if (!value) {
    return EMPTY_AGE_INPUT_SEGMENTS;
  }

  const match = ISO_DATE_REGEX.exec(value);
  if (!match) {
    return EMPTY_AGE_INPUT_SEGMENTS;
  }

  return { year: match[1], month: match[2], day: match[3] };
}

export function sanitizeAgeInputSegmentValue(
  segmentKey: AgeInputSegmentKey,
  rawValue: string
): string {
  return rawValue
    .replace(DIGITS_ONLY_REGEX, '')
    .slice(0, AGE_INPUT_SEGMENT_MAX_LENGTH[segmentKey]);
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function getMaxDaysInMonth(month: number, year: number | null): number {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return FALLBACK_DAYS_IN_MONTH;
  }

  if (month === 2) {
    if (year === null) {
      return 29;
    }

    return isLeapYear(year) ? 29 : 28;
  }

  if (MONTHS_WITH_30_DAYS.has(month)) {
    return 30;
  }

  return 31;
}

function getMonthContext(segments: AgeInputSegments): number | null {
  if (segments.month === '') {
    return null;
  }

  const monthNum = Number(segments.month);
  if (!Number.isInteger(monthNum) || monthNum < 1 || monthNum > 12) {
    return null;
  }

  return monthNum;
}

function getYearContext(segments: AgeInputSegments): number | null {
  if (segments.year.length !== 4) {
    return null;
  }

  const yearNum = Number(segments.year);
  if (!Number.isFinite(yearNum)) {
    return null;
  }

  return yearNum;
}

export function clampAgeInputSegmentValue(
  segmentKey: AgeInputSegmentKey,
  rawValue: string,
  segments: AgeInputSegments
): string {
  if (rawValue === '') {
    return '';
  }

  const num = Number(rawValue);
  if (!Number.isFinite(num)) {
    return rawValue;
  }

  if (segmentKey === 'month') {
    return num > MAX_MONTH ? String(MAX_MONTH) : rawValue;
  }

  if (segmentKey === 'day') {
    const monthNum = getMonthContext(segments);
    const yearNum = getYearContext(segments);
    const max =
      monthNum !== null
        ? getMaxDaysInMonth(monthNum, yearNum)
        : FALLBACK_DAYS_IN_MONTH;

    return num > max ? String(max).padStart(2, '0') : rawValue;
  }

  if (segmentKey === 'year') {
    const currentYear = new Date().getFullYear();

    return num > currentYear ? String(currentYear) : rawValue;
  }

  return rawValue;
}

export function clampAgeInputDayWithMonthAndYear(
  segments: AgeInputSegments
): AgeInputSegments {
  if (segments.day === '') {
    return segments;
  }

  const clampedDay = clampAgeInputSegmentValue('day', segments.day, segments);
  if (clampedDay === segments.day) {
    return segments;
  }

  return { ...segments, day: clampedDay };
}

export function formatAgeInputSegmentsAsIsoDate(
  segments: AgeInputSegments
): string | null {
  const { day, month, year } = segments;
  if (year.length !== 4 || month.length === 0 || day.length === 0) {
    return null;
  }

  const yearNum = Number(year);
  const monthNum = Number(month);
  const dayNum = Number(day);
  if (Number.isNaN(yearNum) || Number.isNaN(monthNum) || Number.isNaN(dayNum)) {
    return null;
  }

  const paddedYear = String(yearNum).padStart(4, '0');
  const paddedMonth = String(monthNum).padStart(2, '0');
  const paddedDay = String(dayNum).padStart(2, '0');

  return `${paddedYear}-${paddedMonth}-${paddedDay}`;
}
