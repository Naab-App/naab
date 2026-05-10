import type { FloatingSlabState } from '@/components/ui/floating-list-slab';

export interface TagComboboxHighlightContextValue {
  slab: FloatingSlabState | null;
}

export interface TagComboboxRenderTagContext {
  onRemove: () => void;
}

export interface TagComboboxRenderOptionContext {
  selected: boolean;
  onSelect: () => void;
  isUnderSlab: boolean;
}
