import * as React from 'react';
import { useTranslation } from 'react-i18next';
import {
  type TimeZoneOption,
  getTimeZoneOptions
} from '@/utils/common/time-zone';

const MAX_RECENT = 3;
const RECENT_STORAGE_KEY = 'naab:recent-time-zones';

function readRecentTimeZones(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((v): v is string => typeof v === 'string');
  } catch {
    return [];
  }
}

function writeRecentTimeZones(values: string[]): void {
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(values));
  } catch {
    void 0;
  }
}

function addToRecentTimeZones(timeZone: string): string[] {
  const current = readRecentTimeZones();
  const updated = [timeZone, ...current.filter((v) => v !== timeZone)].slice(
    0,
    MAX_RECENT
  );
  writeRecentTimeZones(updated);

  return updated;
}

interface TimeZoneSelectorPropsHook {
  value: string;
  onChange: (timeZone: string) => void;
}

export function useTimeZoneSelector(props: TimeZoneSelectorPropsHook) {
  const { value, onChange } = props;
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [recentValues, setRecentValues] = React.useState(readRecentTimeZones);

  const isArabic = i18n.language.startsWith('ar');
  const locale = isArabic ? 'ar-EG' : 'en-US';

  const allOptions = React.useMemo(
    () => getTimeZoneOptions({ locale }),
    [locale]
  );

  const selectedOption = React.useMemo(
    () => allOptions.find((o) => o.value === value),
    [allOptions, value]
  );

  const recentOptions = React.useMemo(() => {
    if (query.trim()) return [];
    const optionMap = new Map(allOptions.map((o) => [o.value, o]));

    return recentValues
      .map((v) => optionMap.get(v))
      .filter((o): o is TimeZoneOption => o !== undefined);
  }, [allOptions, recentValues, query]);

  const options = React.useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (normalizedQuery) {
      return allOptions.filter((o) => o.searchLabel.includes(normalizedQuery));
    }

    if (recentOptions.length === 0) {
      return allOptions;
    }

    const recentValueSet = new Set(recentOptions.map((option) => option.value));

    return [
      ...recentOptions,
      ...allOptions.filter((option) => !recentValueSet.has(option.value))
    ];
  }, [allOptions, query, recentOptions]);

  const handleSelect = React.useCallback(
    (timeZone: string) => {
      onChange(timeZone);
      setRecentValues(addToRecentTimeZones(timeZone));
      setIsOpen(false);
      setQuery('');
    },
    [onChange]
  );

  const handleOpenChange = React.useCallback((open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setQuery('');
    }
  }, []);

  const triggerLabel = selectedOption?.compactOffsetLabel ?? value;

  return {
    isOpen,
    isArabic,
    query,
    options,
    triggerLabel,
    setQuery,
    handleSelect,
    handleOpenChange
  };
}
