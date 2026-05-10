import type { Dispatch, SetStateAction } from 'react';

export interface TagComboboxPropsHook<T> {
  items: T[];
  selectedIds: string[];
  onSelectedIdsChange: Dispatch<SetStateAction<string[]>>;
  getItemId: (item: T) => string;
  getSearchableText?: (item: T) => string;
}
