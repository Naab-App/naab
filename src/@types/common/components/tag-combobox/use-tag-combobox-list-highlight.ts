import type { FloatingSlabState } from '@/components/ui/floating-list-slab';
import type { MutableRefObject } from 'react';

export type GetItemId<T> = (item: T) => string;

export interface UseTagComboboxListHighlightOptions<T> {
  isOpen: boolean;
  search: string;
  filteredItems: T[];
  getItemId: GetItemId<T>;
  listContainerElement: HTMLDivElement | null;
}

export interface UseTagComboboxListHighlightResult {
  highlightedIndex: number;
  highlightedIndexRef: MutableRefObject<number>;
  slabHighlight: FloatingSlabState | null;
  setHighlightIndex: (index: number) => void;
  requestHighlightForRow: (index: number) => void;
  onArrowDown: () => void;
  onArrowUp: () => void;
}
