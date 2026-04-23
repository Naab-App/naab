import type {
  TimeZoneDateParts,
  TimeZoneOption
} from '@/@types/common/utils/time-zone';
import { isArabicLocale } from '@/utils/common/date-format';

export type {
  TimeZoneDateParts,
  TimeZoneOption
} from '@/@types/common/utils/time-zone';

const DEFAULT_TIME_ZONE = 'UTC';
const DEFAULT_LOCALE = 'en-US';
const DEFAULT_PARTS_LOCALE = 'en-US-u-nu-latn';
const DATE_PARTS_FORMATTER_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
};
const TIME_PARTS_FORMATTER_OPTIONS: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
};
const OFFSET_LABEL_REGEX = /^GMT([+-])(\d{1,2})(?::?(\d{2}))?$/;
const NORMALIZED_OFFSET_LABEL_REGEX = /^GMT([+-])(\d{2}):(\d{2})$/;
const MAX_TIME_ZONE_OPTIONS_CACHE_SIZE = 24;

const WEEKDAY_INDEX_BY_SHORT: Record<string, number> = {
  sun: 0,
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6
};

const cachedOptionsByKey = new Map<string, TimeZoneOption[]>();
const canonicalTimeZoneCache = new Map<string, string | null>();
let cachedSupportedTimeZones: string[] | null = null;

function resolveTimeZone(timeZone?: string): string {
  return getCanonicalTimeZone(timeZone) ?? getSystemTimeZone();
}

function resolveLocale(locale?: string): string {
  return locale || DEFAULT_LOCALE;
}

function getPartValue(
  date: Date,
  timeZone: string | undefined,
  formatterOptions: Intl.DateTimeFormatOptions,
  partType: Intl.DateTimeFormatPartTypes,
  locale: string = DEFAULT_PARTS_LOCALE
): string | null {
  try {
    const parts = new Intl.DateTimeFormat(locale, {
      timeZone: resolveTimeZone(timeZone),
      ...formatterOptions
    }).formatToParts(date);

    return parts.find((part) => part.type === partType)?.value ?? null;
  } catch {
    return null;
  }
}

function getNumericPart(
  date: Date,
  timeZone: string | undefined,
  formatterOptions: Intl.DateTimeFormatOptions,
  partType: Intl.DateTimeFormatPartTypes
): number {
  const value = getPartValue(
    date,
    timeZone,
    formatterOptions,
    partType,
    DEFAULT_PARTS_LOCALE
  );
  if (!value) {
    return Number.NaN;
  }

  return Number(value);
}

function compareByLocale(left: string, right: string, locale: string): number {
  return left.localeCompare(right, locale, {
    sensitivity: 'base'
  });
}

function normalizeOffsetLabel(rawLabel: string | null): string {
  if (!rawLabel) return 'GMT+00:00';

  const normalized = rawLabel
    .replace('UTC', 'GMT')
    .replace('\u2212', '-')
    .trim();
  if (normalized === 'GMT') return 'GMT+00:00';

  const match = normalized.match(OFFSET_LABEL_REGEX);
  if (!match) return 'GMT+00:00';

  const sign = match[1];
  const hours = match[2]?.padStart(2, '0') ?? '00';
  const minutes = (match[3] ?? '00').padStart(2, '0');

  return `GMT${sign}${hours}:${minutes}`;
}

function offsetMinutesFromLabel(offsetLabel: string): number {
  const match = offsetLabel.match(NORMALIZED_OFFSET_LABEL_REGEX);
  if (!match) return 0;

  const sign = match[1] === '-' ? -1 : 1;
  const hours = Number(match[2]);
  const minutes = Number(match[3]);

  return sign * (hours * 60 + minutes);
}

function compactOffsetLabel(offsetLabel: string): string {
  const match = offsetLabel.match(NORMALIZED_OFFSET_LABEL_REGEX);
  if (!match) return offsetLabel;

  const sign = match[1];
  const hour = String(Number(match[2]));
  const minutes = match[3];

  if (minutes === '00') {
    return `GMT${sign}${hour}`;
  }

  return `GMT${sign}${hour}:${minutes}`;
}

export function getDateKeyFromDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function getSystemTimeZone(): string {
  try {
    const resolvedTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    return getCanonicalTimeZone(resolvedTimeZone) ?? DEFAULT_TIME_ZONE;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

export function getCanonicalTimeZone(
  timeZone: string | null | undefined
): string | null {
  if (!timeZone) {
    return null;
  }
  if (canonicalTimeZoneCache.has(timeZone)) {
    return canonicalTimeZoneCache.get(timeZone) ?? null;
  }

  try {
    const canonicalTimeZone = new Intl.DateTimeFormat(DEFAULT_PARTS_LOCALE, {
      timeZone
    }).resolvedOptions().timeZone;

    canonicalTimeZoneCache.set(timeZone, canonicalTimeZone);

    return canonicalTimeZone;
  } catch {
    canonicalTimeZoneCache.set(timeZone, null);

    return null;
  }
}

export function getSupportedTimeZones(): string[] {
  if (cachedSupportedTimeZones) {
    return [...cachedSupportedTimeZones];
  }

  const supportedValuesOf = (
    Intl as unknown as {
      supportedValuesOf?: (key: 'timeZone') => string[];
    }
  ).supportedValuesOf;

  if (typeof supportedValuesOf === 'function') {
    try {
      const supported = supportedValuesOf('timeZone');
      if (supported.length > 0) {
        cachedSupportedTimeZones = supported;

        return [...cachedSupportedTimeZones];
      }
    } catch {
      void 0;
    }
  }

  const systemTimeZone = getSystemTimeZone();
  if (systemTimeZone === DEFAULT_TIME_ZONE) {
    cachedSupportedTimeZones = [DEFAULT_TIME_ZONE];

    return [...cachedSupportedTimeZones];
  }

  cachedSupportedTimeZones = [DEFAULT_TIME_ZONE, systemTimeZone];

  return [...cachedSupportedTimeZones];
}

export function getTimeZoneOffsetLabel(
  timeZone: string,
  date: Date = new Date()
): string {
  const offset = getPartValue(
    date,
    timeZone,
    {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'shortOffset'
    },
    'timeZoneName',
    DEFAULT_PARTS_LOCALE
  );

  return normalizeOffsetLabel(offset);
}

export function getTimeZoneOffsetMinutes(
  timeZone: string,
  date: Date = new Date()
): number {
  return offsetMinutesFromLabel(getTimeZoneOffsetLabel(timeZone, date));
}

export function getTimeZoneCity(timeZone: string): string {
  const city = timeZone.split('/').at(-1) ?? timeZone;

  return city.replace(/_/g, ' ');
}

export function getTimeZoneLongName(
  timeZone: string,
  date: Date = new Date(),
  locale?: string
): string {
  const longName = getPartValue(
    date,
    timeZone,
    {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'long'
    },
    'timeZoneName',
    resolveLocale(locale)
  );

  return longName || timeZone;
}

export function getDateKeyInTimeZone(date: Date, timeZone?: string): string {
  const parts = getDatePartsInTimeZone(date, timeZone);
  const month = String(parts.month).padStart(2, '0');
  const day = String(parts.day).padStart(2, '0');

  return `${parts.year}-${month}-${day}`;
}

export function getDatePartsInTimeZone(
  date: Date,
  timeZone?: string
): TimeZoneDateParts {
  const year = getNumericPart(
    date,
    timeZone,
    DATE_PARTS_FORMATTER_OPTIONS,
    'year'
  );
  const month = getNumericPart(
    date,
    timeZone,
    DATE_PARTS_FORMATTER_OPTIONS,
    'month'
  );
  const day = getNumericPart(
    date,
    timeZone,
    DATE_PARTS_FORMATTER_OPTIONS,
    'day'
  );

  if (Number.isNaN(year) || Number.isNaN(month) || Number.isNaN(day)) {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate()
    };
  }

  return { year, month, day };
}

export function createDateInTimeZone(
  parts: TimeZoneDateParts & { hour: number; minute: number },
  timeZone: string
): Date {
  const toUtcTime = () =>
    Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      0,
      0
    );
  const baseUtc = toUtcTime();
  let resolvedUtc = baseUtc;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const offsetMinutes = getTimeZoneOffsetMinutes(
      timeZone,
      new Date(resolvedUtc)
    );
    const nextUtc = toUtcTime() - offsetMinutes * 60_000;

    if (nextUtc === resolvedUtc) {
      break;
    }
    resolvedUtc = nextUtc;
  }

  return new Date(resolvedUtc);
}

export function getTimePartsInTimeZone(
  date: Date,
  timeZone?: string
): { hour: number; minute: number } {
  const hour = getNumericPart(
    date,
    timeZone,
    TIME_PARTS_FORMATTER_OPTIONS,
    'hour'
  );
  const minute = getNumericPart(
    date,
    timeZone,
    TIME_PARTS_FORMATTER_OPTIONS,
    'minute'
  );

  return {
    hour: Number.isNaN(hour) ? 0 : hour,
    minute: Number.isNaN(minute) ? 0 : minute
  };
}

export function getWeekdayIndexInTimeZone(
  date: Date,
  timeZone?: string
): number {
  const weekdayShort = getPartValue(
    date,
    timeZone,
    {
      weekday: 'short'
    },
    'weekday',
    DEFAULT_PARTS_LOCALE
  );

  if (!weekdayShort) {
    return date.getDay();
  }

  return (
    WEEKDAY_INDEX_BY_SHORT[weekdayShort.toLowerCase().slice(0, 3)] ??
    date.getDay()
  );
}

export function formatTimeInTimeZone(
  date: Date,
  timeZone: string | undefined,
  locale: string
): string {
  const resolved = resolveLocale(locale);
  const digitOpts = isArabicLocale(resolved)
    ? ({ numberingSystem: 'latn' } as const)
    : {};
  try {
    return new Intl.DateTimeFormat(resolved, {
      timeZone: resolveTimeZone(timeZone),
      hour: 'numeric',
      minute: '2-digit',
      ...digitOpts
    }).format(date);
  } catch {
    return date.toLocaleTimeString(resolved, {
      hour: 'numeric',
      minute: '2-digit',
      ...digitOpts
    });
  }
}

export function getTimeZoneOptions(
  params: { date?: Date; locale?: string } = {}
): TimeZoneOption[] {
  const date = params.date ?? new Date();
  const locale = resolveLocale(params.locale);

  const cacheKey = `${locale}|${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
  const cached = cachedOptionsByKey.get(cacheKey);
  if (cached) {
    return cached;
  }

  const options = getSupportedTimeZones()
    .map((timeZone) => {
      const offsetLabel = getTimeZoneOffsetLabel(timeZone, date);
      const offsetMinutes = offsetMinutesFromLabel(offsetLabel);
      const longName = getTimeZoneLongName(timeZone, date, locale);
      const city = getTimeZoneCity(timeZone);
      const compactLabel = compactOffsetLabel(offsetLabel);

      return {
        value: timeZone,
        offsetLabel,
        compactOffsetLabel: compactLabel,
        offsetMinutes,
        longName,
        city,
        searchLabel:
          `${offsetLabel} ${compactLabel} ${longName} ${city} ${timeZone}`.toLowerCase()
      } satisfies TimeZoneOption;
    })
    .sort((a, b) => {
      const offsetDiff = a.offsetMinutes - b.offsetMinutes;
      if (offsetDiff !== 0) {
        return offsetDiff;
      }

      const nameDiff = compareByLocale(a.longName, b.longName, locale);
      if (nameDiff !== 0) {
        return nameDiff;
      }

      const cityDiff = compareByLocale(a.city, b.city, locale);
      if (cityDiff !== 0) {
        return cityDiff;
      }

      return compareByLocale(a.value, b.value, locale);
    });

  if (cachedOptionsByKey.size >= MAX_TIME_ZONE_OPTIONS_CACHE_SIZE) {
    cachedOptionsByKey.clear();
  }

  cachedOptionsByKey.set(cacheKey, options);

  return options;
}
