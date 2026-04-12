import type { Dispatch, KeyboardEvent, MouseEvent, SetStateAction } from 'react';
import { useCallback, useMemo, useRef, useState } from 'react';

export interface UseTagComboboxOptions<T> {
  items: T[];
  selectedIds: string[];
  onSelectedIdsChange: Dispatch<SetStateAction<string[]>>;
  getItemId: (item: T) => string;
  getSearchableText?: (item: T) => string;
}
export function getTagComboboxDefaultSearchableText<T>(item: T): string {
  if (item && typeof item === 'object' && 'name' in item) {
    const name = (item as { name: unknown }).name;
    if (typeof name === 'string') return name;
  }

  return '';
}

export function useTagCombobox<T>(options: UseTagComboboxOptions<T>) {
  const {
    items,
    selectedIds,
    onSelectedIdsChange,
    getItemId,
    getSearchableText: getSearchableTextProp
  } = options;

  const getSearchableText =
    getSearchableTextProp ?? getTagComboboxDefaultSearchableText;

  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedItems = useMemo(
    () =>
      items.filter((item) => selectedIds.includes(getItemId(item))),
    [items, selectedIds, getItemId]
  );

  const filteredItems = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) return items;

    return items.filter((item) =>
      getSearchableText(item).toLowerCase().includes(query)
    );
  }, [items, search, getSearchableText]);

  const toggle = useCallback(
    (id: string) => {
      onSelectedIdsChange((previous: string[]) =>
        previous.includes(id)
          ? previous.filter((x) => x !== id)
          : [...previous, id]
      );
      setSearch('');
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [onSelectedIdsChange]
  );

  const remove = useCallback(
    (id: string) => {
      onSelectedIdsChange((previous: string[]) =>
        previous.filter((x) => x !== id)
      );
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [onSelectedIdsChange]
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setSearch('');
        inputRef.current?.blur();
      }
      if (
        event.key === 'Backspace' &&
        search === '' &&
        selectedItems.length > 0
      ) {
        const lastSelected = selectedItems[selectedItems.length - 1];
        if (lastSelected) remove(getItemId(lastSelected));
      }
    },
    [search, selectedItems, remove, getItemId]
  );

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
    if (!open) setSearch('');
  }, []);

  const handleContainerClick = useCallback(
    (event: MouseEvent) => {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
      inputRef.current?.focus();
    },
    [isOpen]
  );

  const focusInput = useCallback(() => {
    setIsOpen(true);
  }, []);

  return {
    search,
    setSearch,
    isOpen,
    inputRef,
    containerRef,
    selectedItems,
    filteredItems,
    selectedIds,
    toggle,
    remove,
    handleKeyDown,
    handleOpenChange,
    handleContainerClick,
    focusInput,
    getItemId
  };
}

export type UseTagComboboxReturn<T> = ReturnType<typeof useTagCombobox<T>>;
