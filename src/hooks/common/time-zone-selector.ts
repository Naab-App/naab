import * as React from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useTranslation } from 'react-i18next';
import { useFloatingListHighlight } from '@/hooks/common/floating-list-highlight';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import {
  type TimeZoneOption,
  getTimeZoneOptions
} from '@/utils/common/time-zone';

type TimeZoneVirtualItem =
  | { type: 'header'; offsetLabel: string }
  | { type: 'option'; option: TimeZoneOption };

interface TimeZoneHighlightItem {
  option: TimeZoneOption;
  flatIndex: number;
}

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

interface TimeZoneSelectorPropsHook {
  value: string;
  onChange: (timeZone: string) => void;
}

export function useTimeZoneSelector(props: TimeZoneSelectorPropsHook) {
  const { value, onChange } = props;
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const [scrollElement, setScrollElement] =
    React.useState<HTMLDivElement | null>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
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

  const highlightItems = React.useMemo(() => {
    const items: TimeZoneHighlightItem[] = [];
    for (let flatIndex = 0; flatIndex < flatItems.length; flatIndex += 1) {
      const item = flatItems[flatIndex];
      if (item?.type === 'option') {
        items.push({ option: item.option, flatIndex });
      }
    }

    return items;
  }, [flatItems]);

  const virtualizer = useVirtualizer({
    count: flatItems.length,
    getScrollElement: () => scrollElement,
    estimateSize: (index) =>
      flatItems[index]?.type === 'header' ? HEADER_HEIGHT : OPTION_HEIGHT,
    overscan: 10
  });

  const selectedHighlightIndex = React.useMemo(
    () => highlightItems.findIndex((item) => item.option.value === value),
    [highlightItems, value]
  );

  const optionIndexByValue = React.useMemo(
    () =>
      new Map(
        highlightItems.map((item, index) => [item.option.value, index] as const)
      ),
    [highlightItems]
  );

  const {
    highlightedIndex,
    highlightedIndexRef,
    slabHighlight,
    requestHighlightForIndex,
    onArrowDown,
    onArrowUp
  } = useFloatingListHighlight<TimeZoneHighlightItem>({
    isOpen,
    items: highlightItems,
    getItemKey: (item) => item.option.value,
    listContainerElement: scrollElement,
    resetKey: query,
    initialIndex: query.trim() ? 0 : selectedHighlightIndex,
    onScrollToItem: (item, _index, reason) => {
      virtualizer.scrollToIndex(item.flatIndex, {
        align: reason === 'initial' ? 'center' : 'auto'
      });
    }
  });

  const handleSelect = React.useCallback(
    (timeZone: string) => {
      onChange(timeZone);
      setRecentValues(addToRecentTimeZones(timeZone));
      setIsOpen(false);
      setQuery('');
    },
    [onChange]
  );

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen) {
        return;
      }

      if (e.key === 'ArrowDown') {
        if (highlightItems.length === 0) return;
        e.preventDefault();
        onArrowDown();
      } else if (e.key === 'ArrowUp') {
        if (highlightItems.length === 0) return;
        e.preventDefault();
        onArrowUp();
      } else if (e.key === 'Enter') {
        if (highlightItems.length === 0) return;
        e.preventDefault();
        const item = highlightItems[highlightedIndexRef.current];
        if (item) {
          handleSelect(item.option.value);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setIsOpen(false);
        setQuery('');
        searchInputRef.current?.blur();
      }
    },
    [
      isOpen,
      highlightItems,
      highlightedIndexRef,
      handleSelect,
      onArrowDown,
      onArrowUp
    ]
  );

  const handleOpenChange = React.useCallback((open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setQuery('');
    }
  }, []);

  React.useEffect(() => {
    if (isOpen && searchInputRef.current && canAutoFocus()) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 0);
    }
  }, [isOpen]);

  const triggerLabel = selectedOption?.compactOffsetLabel ?? value;

  return {
    isOpen,
    isArabic,
    query,
    flatItems,
    recentOptions,
    virtualizer,
    highlightedIndex,
    slabHighlight,
    optionIndexByValue,
    triggerLabel,
    searchInputRef,
    setScrollElement,
    setQuery,
    requestHighlightForIndex,
    handleSelect,
    handleKeyDown,
    handleOpenChange
  };
}
