import * as React from 'react';
import { useFloatingListHighlight } from '@/hooks/common/floating-list-highlight';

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
}

export function useDropdownListNavigation<T>(
  props: UseDropdownListNavigationProps<T>
) {
  const highlight = useFloatingListHighlight(props);
  const { highlightedIndexRef, onArrowDown, onArrowUp } = highlight;

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent) => {
      if (!props.isOpen) return false;

      switch (event.key) {
        case 'Escape':
          event.preventDefault();
          props.onClose?.();
          return true;
        case 'ArrowDown':
        case 'ArrowUp':
          if (props.items.length === 0) return false;
          event.preventDefault();
          if (event.key === 'ArrowDown') onArrowDown();
          else onArrowUp();
          return true;
        case 'Enter': {
          if (event.repeat || event.nativeEvent.isComposing) return false;
          const index = highlightedIndexRef.current;
          const item = props.items[index];
          if (!item) return false;
          event.preventDefault();
          if (props.stopPropagationOnSelect) event.stopPropagation();
          props.onSelect(item, index);
          return true;
        }
        default:
          return false;
      }
    },
    [
      highlightedIndexRef,
      props.isOpen,
      props.items,
      onArrowDown,
      onArrowUp,
      props.onClose,
      props.onSelect,
      props.stopPropagationOnSelect
    ]
  );

  return React.useMemo(
    () => ({ ...highlight, handleKeyDown }),
    [handleKeyDown, highlight]
  );
}
