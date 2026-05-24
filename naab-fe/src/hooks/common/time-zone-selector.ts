import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { resolveLocale } from '@/integrations/i18n/config';
import {
  type TimeZoneOption,
  getTimeZoneOptions
} from '@/utils/common/time-zone';

const MAX_RECENT = 3;
const RECENT_STORAGE_KEY = 'naab:recent-time-zones';
const INTL_LOCALE_BY_APP_LOCALE = {
  ar: 'ar-EG',
  en: 'en-US'
} as const;

function isLocalStorageAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined'
  );
}

function readRecentTimeZones(): string[] {
  if (!isLocalStorageAvailable()) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(RECENT_STORAGE_KEY) ?? '[]'
    );

    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string')
      : [];
  } catch {
    return [];
  }
}

function writeRecentTimeZones(values: string[]): void {
  if (!isLocalStorageAvailable()) {
    return;
  }
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(values));
  } catch {
    /* storage unavailable */
  }
}

function touchRecentTimeZone(recent: string[], timeZone: string): string[] {
  return [timeZone, ...recent.filter((v) => v !== timeZone)].slice(
    0,
    MAX_RECENT
  );
}

function buildTimeZoneSelectorOptions(
  allOptions: TimeZoneOption[],
  query: string,
  recentValues: string[]
): TimeZoneOption[] {
  const normalizedQuery = query.trim().toLowerCase();
  if (normalizedQuery) {
    return allOptions.filter((o) => o.searchLabel.includes(normalizedQuery));
  }

  if (recentValues.length === 0) {
    return allOptions;
  }

  const optionMap = new Map(allOptions.map((o) => [o.value, o]));
  const recentOptions = recentValues
    .map((v) => optionMap.get(v))
    .filter((o): o is TimeZoneOption => o !== undefined);

  if (recentOptions.length === 0) {
    return allOptions;
  }

  const recentSet = new Set(recentOptions.map((o) => o.value));

  return [
    ...recentOptions,
    ...allOptions.filter((o) => !recentSet.has(o.value))
  ];
}

interface TimeZoneSelectorPropsHook {
  value: string;
  onChange: (timeZone: string) => void;
}

export function useTimeZoneSelector(props: TimeZoneSelectorPropsHook) {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [recentValues, setRecentValues] = useState(readRecentTimeZones);

  const locale =
    INTL_LOCALE_BY_APP_LOCALE[resolveLocale(i18n.language)];

  const allOptions = useMemo(() => getTimeZoneOptions({ locale }), [locale]);

  const selectedOption = useMemo(
    () => allOptions.find((o) => o.value === props.value),
    [allOptions, props.value]
  );

  const options = useMemo(
    () => buildTimeZoneSelectorOptions(allOptions, query, recentValues),
    [allOptions, query, recentValues]
  );

  const handleSelect = useCallback(
    (timeZone: string) => {
      props.onChange(timeZone);
      setRecentValues((prev) => {
        const updated = touchRecentTimeZone(prev, timeZone);
        writeRecentTimeZones(updated);

        return updated;
      });
      setIsOpen(false);
      setQuery('');
    },
    [props.onChange]
  );

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
    if (!open) setQuery('');
  }, []);

  return {
    isOpen,
    query,
    options,
    triggerLabel: selectedOption?.compactOffsetLabel ?? props.value,
    setQuery,
    handleSelect,
    handleOpenChange
  };
}
