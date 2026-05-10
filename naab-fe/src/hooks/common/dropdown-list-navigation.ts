import * as React from 'react';
import {
  type FloatingListHighlightScrollReason,
  useFloatingListHighlight
} from '@/hooks/common/floating-list-highlight';

interface UseDropdownListNavigationProps<T> {
  isOpen: boolean;
  items: T[];
  getItemKey: (item: T) => string | number;
  listContainerElement: HTMLElement | null;
  resetKey?: string | number | boolean | null;
  initialIndex?: number;
  itemAttribute?: string;
  stopPropagationOnSelect?: boolean;
  onSelect: (item: T, index: number) => void;
  onClose?: () => void;
  onScrollToItem?: (
    item: T,
    index: number,
    reason: FloatingListHighlightScrollReason
  ) => void;
}

function hasNavigationItems(length: number) {
  return length > 0;
}

export function useDropdownListNavigation<T>(
  props: UseDropdownListNavigationProps<T>
) {
  const {
    isOpen,
    items,
    getItemKey,
    listContainerElement,
    resetKey,
    initialIndex,
    itemAttribute,
    stopPropagationOnSelect,
    onSelect,
    onClose,
    onScrollToItem
  } = props;
  const itemsRef = React.useRef(items);
  itemsRef.current = items;

  const {
    highlightedIndex,
    highlightedIndexRef,
    slabHighlight,
    requestHighlightForIndex,
    onArrowDown,
    onArrowUp
  } = useFloatingListHighlight<T>({
    isOpen,
    items,
    getItemKey,
    listContainerElement,
    resetKey,
    initialIndex,
    itemAttribute,
    onScrollToItem
  });

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent) => {
      if (!isOpen) {
        return false;
      }

      const length = itemsRef.current.length;
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose?.();

        return true;
      }

      if (!hasNavigationItems(length)) {
        return false;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        onArrowDown();

        return true;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        onArrowUp();

        return true;
      }

      if (event.key === 'Enter') {
        if (event.repeat || event.nativeEvent.isComposing) {
          return false;
        }

        const item = itemsRef.current[highlightedIndexRef.current];
        if (!item) {
          return false;
        }

        event.preventDefault();
        if (stopPropagationOnSelect) {
          event.stopPropagation();
        }
        onSelect(item, highlightedIndexRef.current);

        return true;
      }

      return false;
    },
    [
      highlightedIndexRef,
      isOpen,
      onClose,
      onArrowDown,
      onArrowUp,
      onSelect,
      stopPropagationOnSelect
    ]
  );

  return React.useMemo(
    () => ({
      highlightedIndex,
      highlightedIndexRef,
      slabHighlight,
      requestHighlightForIndex,
      handleKeyDown
    }),
    [
      handleKeyDown,
      highlightedIndex,
      highlightedIndexRef,
      requestHighlightForIndex,
      slabHighlight
    ]
  );
}
