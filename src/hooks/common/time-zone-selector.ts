import * as React from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useTranslation } from 'react-i18next';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import {
  type TimeZoneOption,
  getTimeZoneOptions
} from '@/utils/common/time-zone';

type TimeZoneVirtualItem =
  | { type: 'header'; offsetLabel: string }
  | { type: 'option'; option: TimeZoneOption };

const HEADER_HEIGHT = 32;
const OPTION_HEIGHT = 40;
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

interface UseTimeZoneSelectorOptions {
  value: string;
  onChange: (timeZone: string) => void;
}

export function useTimeZoneSelector(options: UseTimeZoneSelectorOptions) {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [scrollElement, setScrollElement] =
    React.useState<HTMLDivElement | null>(null);
  const [highlightedIndex, setHighlightedIndex] = React.useState(-1);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const [recentValues, setRecentValues] = React.useState(readRecentTimeZones);

  const isArabic = i18n.language.startsWith('ar');
  const locale = isArabic ? 'ar-EG' : 'en-US';

  const allOptions = React.useMemo(
    () => getTimeZoneOptions({ locale }),
    [locale]
  );

  const selectedOption = React.useMemo(
    () => allOptions.find((o) => o.value === options.value),
    [allOptions, options.value]
  );

  const recentOptions = React.useMemo(() => {
    if (query.trim()) return [];
    const optionMap = new Map(allOptions.map((o) => [o.value, o]));

    return recentValues
      .map((v) => optionMap.get(v))
      .filter((o): o is TimeZoneOption => o !== undefined);
  }, [allOptions, recentValues, query]);

  const filteredOptions = React.useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return allOptions;

    return allOptions.filter((o) => o.searchLabel.includes(normalizedQuery));
  }, [allOptions, query]);

  const flatItems = React.useMemo(() => {
    const items: TimeZoneVirtualItem[] = [];
    let lastOffset: string | null = null;

    for (const option of filteredOptions) {
      if (option.offsetLabel !== lastOffset) {
        items.push({ type: 'header', offsetLabel: option.offsetLabel });
        lastOffset = option.offsetLabel;
      }
      items.push({ type: 'option', option });
    }

    return items;
  }, [filteredOptions]);

  const optionIndices = React.useMemo(() => {
    const indices: number[] = [];
    for (let i = 0; i < flatItems.length; i++) {
      const item = flatItems[i];
      if (item?.type === 'option') {
        indices.push(i);
      }
    }

    return indices;
  }, [flatItems]);

  const virtualizer = useVirtualizer({
    count: flatItems.length,
    getScrollElement: () => scrollElement,
    estimateSize: (index) =>
      flatItems[index]?.type === 'header' ? HEADER_HEIGHT : OPTION_HEIGHT,
    overscan: 10
  });

  const handleSelect = React.useCallback(
    (timeZone: string) => {
      options.onChange(timeZone);
      setRecentValues(addToRecentTimeZones(timeZone));
      setIsOpen(false);
      setQuery('');
      setHighlightedIndex(-1);
    },
    [options]
  );

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen || optionIndices.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const currentPos = optionIndices.indexOf(prev);
          const nextPos = Math.min(currentPos + 1, optionIndices.length - 1);
          const nextIndex = optionIndices[nextPos] ?? prev;
          virtualizer.scrollToIndex(nextIndex);

          return nextIndex;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const currentPos = optionIndices.indexOf(prev);
          const nextPos = Math.max(currentPos - 1, 0);
          const nextIndex = optionIndices[nextPos] ?? prev;
          virtualizer.scrollToIndex(nextIndex);

          return nextIndex;
        });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = flatItems[highlightedIndex];
        if (item?.type === 'option') {
          handleSelect(item.option.value);
        }
      }
    },
    [
      isOpen,
      optionIndices,
      flatItems,
      highlightedIndex,
      handleSelect,
      virtualizer
    ]
  );

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (open) {
        const selectedFlatIndex = flatItems.findIndex(
          (item) =>
            item.type === 'option' && item.option.value === options.value
        );
        const initialIndex = selectedFlatIndex >= 0 ? selectedFlatIndex : -1;
        setHighlightedIndex(initialIndex);
        if (initialIndex >= 0) {
          setTimeout(() => {
            virtualizer.scrollToIndex(initialIndex, { align: 'center' });
          }, 0);
        }
      } else {
        setQuery('');
        setHighlightedIndex(-1);
      }
    },
    [flatItems, options.value, virtualizer]
  );

  React.useEffect(() => {
    if (isOpen && searchInputRef.current && canAutoFocus()) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 0);
    }
  }, [isOpen]);

  React.useEffect(() => {
    if (optionIndices.length > 0 && highlightedIndex >= 0) {
      const stillValid = optionIndices.includes(highlightedIndex);
      const firstIndex = optionIndices[0];
      if (!stillValid && firstIndex !== undefined) {
        setHighlightedIndex(firstIndex);
      }
    }
  }, [optionIndices, highlightedIndex]);

  const triggerLabel = selectedOption?.compactOffsetLabel ?? options.value;

  return {
    isOpen,
    isArabic,
    query,
    flatItems,
    recentOptions,
    virtualizer,
    highlightedIndex,
    triggerLabel,
    searchInputRef,
    setScrollElement,
    setQuery,
    handleSelect,
    handleKeyDown,
    handleOpenChange
  };
}
