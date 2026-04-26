import type {
  TimeZoneDateParts,
  TimeZoneOption
} from '@/@types/common/utils/time-zone';
import { withLatinNumeralsIfArabic } from '@/utils/common/date-format';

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

type DateTimePartMap = Partial<Record<Intl.DateTimeFormatPartTypes, string>>;

function cacheSupportedTimeZones(timeZones: string[]): string[] {
  cachedSupportedTimeZones = timeZones;

  return [...timeZones];
}

function resolveTimeZone(timeZone?: string): string {
  return getCanonicalTimeZone(timeZone) ?? getSystemTimeZone();
}

function resolveLocale(locale?: string): string {
  return locale ?? DEFAULT_LOCALE;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function getDateTimeParts(
  date: Date,
  timeZone: string | undefined,
  formatterOptions: Intl.DateTimeFormatOptions,
  locale: string = DEFAULT_PARTS_LOCALE
): DateTimePartMap | null {
  try {
    return Object.fromEntries(
      new Intl.DateTimeFormat(locale, {
        timeZone: resolveTimeZone(timeZone),
        ...formatterOptions
      })
        .formatToParts(date)
        .map(({ type, value }) => [type, value])
    ) as DateTimePartMap;
  } catch {
    return null;
  }
}

function getPartValue(
  date: Date,
  timeZone: string | undefined,
  formatterOptions: Intl.DateTimeFormatOptions,
  partType: Intl.DateTimeFormatPartTypes,
  locale: string = DEFAULT_PARTS_LOCALE
): string | null {
  return (
    getDateTimeParts(date, timeZone, formatterOptions, locale)?.[partType] ??
    null
  );
}

function getNumericPart(
  parts: DateTimePartMap | null,
  partType: Intl.DateTimeFormatPartTypes
): number {
  const value = parts?.[partType];

  return value ? Number(value) : Number.NaN;
}

function compareByLocale(left: string, right: string, locale: string): number {
  return left.localeCompare(right, locale, { sensitivity: 'base' });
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

  return minutes === '00'
    ? `GMT${sign}${hour}`
    : `GMT${sign}${hour}:${minutes}`;
}

export function getDateKeyFromDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate()
  )}`;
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
        return cacheSupportedTimeZones(supported);
      }
    } catch {
      void 0;
    }
  }

  const systemTimeZone = getSystemTimeZone();

  return cacheSupportedTimeZones(
    systemTimeZone === DEFAULT_TIME_ZONE
      ? [DEFAULT_TIME_ZONE]
      : [DEFAULT_TIME_ZONE, systemTimeZone]
  );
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

  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

export function getDatePartsInTimeZone(
  date: Date,
  timeZone?: string
): TimeZoneDateParts {
  const dateParts = getDateTimeParts(
    date,
    timeZone,
    DATE_PARTS_FORMATTER_OPTIONS
  );
  const parts = {
    year: getNumericPart(dateParts, 'year'),
    month: getNumericPart(dateParts, 'month'),
    day: getNumericPart(dateParts, 'day')
  };

  if (Object.values(parts).some(Number.isNaN)) {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate()
    };
  }

  return parts;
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
    const nextUtc = baseUtc - offsetMinutes * 60_000;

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
  const parts = getDateTimeParts(date, timeZone, TIME_PARTS_FORMATTER_OPTIONS);
  const hour = getNumericPart(parts, 'hour');
  const minute = getNumericPart(parts, 'minute');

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

  return weekdayShort
    ? (WEEKDAY_INDEX_BY_SHORT[weekdayShort.toLowerCase().slice(0, 3)] ??
        date.getDay())
    : date.getDay();
}

export function formatTimeInTimeZone(
  date: Date,
  timeZone: string | undefined,
  locale: string
): string {
  const resolved = resolveLocale(locale);
  const digitOpts = withLatinNumeralsIfArabic(resolved);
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
    .sort(
      (a, b) =>
        a.offsetMinutes - b.offsetMinutes ||
        compareByLocale(a.longName, b.longName, locale) ||
        compareByLocale(a.city, b.city, locale) ||
        compareByLocale(a.value, b.value, locale)
    );

  if (cachedOptionsByKey.size >= MAX_TIME_ZONE_OPTIONS_CACHE_SIZE) {
    cachedOptionsByKey.clear();
  }

  cachedOptionsByKey.set(cacheKey, options);

  return options;
}
