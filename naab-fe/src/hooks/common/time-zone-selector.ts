import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  type TimeZoneOption,
  getTimeZoneOptions
} from '@/utils/common/time-zone';

const MAX_RECENT = 3;
const RECENT_STORAGE_KEY = 'naab:recent-time-zones';

function readRecentTimeZones(): string[] {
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

interface UseTimeZoneSelectorProps {
  value: string;
  onChange: (timeZone: string) => void;
}

export function useTimeZoneSelector(props: UseTimeZoneSelectorProps) {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [recentValues, setRecentValues] = useState(readRecentTimeZones);

  const locale = i18n.language.startsWith('ar') ? 'ar-EG' : 'en-US';
  const allOptions = useMemo(() => getTimeZoneOptions({ locale }), [locale]);

  const triggerLabel = useMemo(
    () =>
      allOptions.find((o) => o.value === props.value)?.compactOffsetLabel ??
      props.value,
    [allOptions, props.value]
  );

  const options = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (normalizedQuery) {
      return allOptions.filter((o) => o.searchLabel.includes(normalizedQuery));
    }

    const optionMap = new Map(allOptions.map((o) => [o.value, o]));
    const recentOptions = recentValues
      .map((v) => optionMap.get(v))
      .filter((o): o is TimeZoneOption => o !== undefined);

    if (recentOptions.length === 0) return allOptions;

    const recentSet = new Set(recentOptions.map((o) => o.value));

    return [
      ...recentOptions,
      ...allOptions.filter((o) => !recentSet.has(o.value))
    ];
  }, [allOptions, query, recentValues]);

  const handleSelect = useCallback(
    (timeZone: string) => {
      props.onChange(timeZone);
      setRecentValues((recent) => {
        const updated = [
          timeZone,
          ...recent.filter((v) => v !== timeZone)
        ].slice(0, MAX_RECENT);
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
    triggerLabel,
    setQuery,
    handleSelect,
    handleOpenChange
  };
}
