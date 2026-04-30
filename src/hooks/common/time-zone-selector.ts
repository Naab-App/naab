import * as React from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useTranslation } from 'react-i18next';
import { useDropdownListNavigation } from '@/hooks/common/dropdown-list-navigation';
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

  const handleSelectHighlightItem = React.useCallback(
    (item: TimeZoneHighlightItem) => {
      handleSelect(item.option.value);
    },
    [handleSelect]
  );

  const handleNavigationClose = React.useCallback(() => {
    setIsOpen(false);
    setQuery('');
    searchInputRef.current?.blur();
  }, []);

  const listNavigation = useDropdownListNavigation<TimeZoneHighlightItem>({
    isOpen,
    items: highlightItems,
    getItemKey: (item) => item.option.value,
    listContainerElement: scrollElement,
    resetKey: query,
    initialIndex: query.trim() ? 0 : selectedHighlightIndex,
    onSelect: handleSelectHighlightItem,
    onClose: handleNavigationClose,
    onScrollToItem: (item, _index, reason) => {
      virtualizer.scrollToIndex(item.flatIndex, {
        align: reason === 'initial' ? 'center' : 'auto'
      });
    }
  });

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
    highlightedIndex: listNavigation.highlightedIndex,
    slabHighlight: listNavigation.slabHighlight,
    optionIndexByValue,
    triggerLabel,
    searchInputRef,
    setScrollElement,
    setQuery,
    requestHighlightForIndex: listNavigation.requestHighlightForIndex,
    handleSelect,
    handleKeyDown: listNavigation.handleKeyDown,
    handleOpenChange
  };
}
