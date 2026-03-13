import * as React from 'react';
import { api } from '@/api';
import type { PatientSummaryListResponse } from '@/api/patients/types';
import { useDebouncer } from '@tanstack/react-pacer';
import { useVirtualizer } from '@tanstack/react-virtual';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

export type PatientPickerItem = PatientSummaryListResponse['data'][number];

interface SelectedPatientDisplay {
  id: string;
  fullName: string;
  photoUrl: string | null;
  customId: string | null;
}

interface UsePatientPickerOptions {
  onSelect: (patient: PatientPickerItem) => void;
  selectedPatientId: string;
  seedPatient?: SelectedPatientDisplay | null;
}

const SCROLL_THRESHOLD = 0.8;
const PAGE_SIZE = 20;

export function usePatientPicker(options: UsePatientPickerOptions) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState('');
  const [debouncedSearch, setDebouncedSearch] = React.useState('');
  const [scrollElement, setScrollElement] =
    React.useState<HTMLDivElement | null>(null);
  const [highlightedIndex, setHighlightedIndex] = React.useState(0);
  const [selectedDisplay, setSelectedDisplay] =
    React.useState<SelectedPatientDisplay | null>(null);

  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const searchDebouncer = useDebouncer(
    (value: string) => {
      setDebouncedSearch(value);
    },
    { wait: SEARCH_INPUT_DEBOUNCE_MS },
    () => null
  );

  const patientsQuery = api.patients.hooks.useInfinitePatientsSummary(
    debouncedSearch,
    { enabled: isOpen, limit: PAGE_SIZE }
  );
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = patientsQuery;

  const items = React.useMemo(() => {
    return patientsQuery.data?.pages.flatMap((page) => page.data) ?? [];
  }, [patientsQuery.data?.pages]);

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => scrollElement,
    estimateSize: () => 52,
    overscan: 5,
    paddingStart: 4,
    paddingEnd: 4
  });

  const handleScroll = React.useCallback(() => {
    if (!scrollElement) return;
    if (!hasNextPage || isFetchingNextPage) return;

    const { scrollTop, scrollHeight, clientHeight } = scrollElement;
    const scrollPercentage = (scrollTop + clientHeight) / scrollHeight;

    if (scrollPercentage > SCROLL_THRESHOLD) {
      void fetchNextPage();
    }
  }, [scrollElement, hasNextPage, isFetchingNextPage, fetchNextPage]);

  React.useEffect(() => {
    if (!scrollElement) return;

    scrollElement.addEventListener('scroll', handleScroll);

    return () => scrollElement.removeEventListener('scroll', handleScroll);
  }, [scrollElement, handleScroll]);

  const handleSelect = React.useCallback(
    (patient: PatientPickerItem) => {
      setSelectedDisplay({
        id: patient.id,
        fullName: patient.fullName,
        photoUrl: patient.photoUrl ?? null,
        customId: patient.customId ?? null
      });
      options.onSelect(patient);
      setIsOpen(false);
      setInputValue('');
      setDebouncedSearch('');
      searchDebouncer.cancel();
      setHighlightedIndex(0);
    },
    [options, searchDebouncer]
  );

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const next = Math.min(prev + 1, items.length - 1);
          virtualizer.scrollToIndex(next);

          return next;
        });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const next = Math.max(prev - 1, 0);
          virtualizer.scrollToIndex(next);

          return next;
        });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const item = items[highlightedIndex];
        if (item) {
          handleSelect(item);
        }
      }
    },
    [isOpen, items, highlightedIndex, handleSelect, virtualizer]
  );

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      setIsOpen(open);
      if (!open) {
        setInputValue('');
        setDebouncedSearch('');
        searchDebouncer.cancel();
        setHighlightedIndex(0);
      }
    },
    [searchDebouncer]
  );

  const setSearchQuery = React.useCallback(
    (value: string) => {
      setInputValue(value);
      searchDebouncer.maybeExecute(value);
      setHighlightedIndex(0);
    },
    [searchDebouncer]
  );

  React.useEffect(() => {
    if (isOpen && searchInputRef.current && canAutoFocus()) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 0);
    }
  }, [isOpen]);

  const displayedPatient = React.useMemo<SelectedPatientDisplay | null>(() => {
    if (selectedDisplay && selectedDisplay.id === options.selectedPatientId) {
      return selectedDisplay;
    }
    if (options.seedPatient?.id === options.selectedPatientId) {
      return options.seedPatient;
    }

    return null;
  }, [selectedDisplay, options.seedPatient, options.selectedPatientId]);

  const isSearching = inputValue !== debouncedSearch;

  return {
    isOpen,
    searchQuery: inputValue,
    items,
    virtualizer,
    isLoading: patientsQuery.isLoading && items.length === 0,
    isFetching: patientsQuery.isFetching || isSearching,
    isFetchingNextPage: patientsQuery.isFetchingNextPage,
    hasNextPage: patientsQuery.hasNextPage,
    selectedPatientId: options.selectedPatientId,
    displayedPatient,
    setScrollElement,
    searchInputRef,
    setSearchQuery,
    handleSelect,
    handleOpenChange,
    highlightedIndex,
    handleKeyDown
  };
}

export type PatientPickerHook = ReturnType<typeof usePatientPicker>;
