import type { Icon } from '@phosphor-icons/react';

export interface DataTablePageLabels {
  allTabLabel?: string;
  entriesKey?: string;
  entriesIcon?: Icon;
  previousLabel?: string;
  nextLabel?: string;
  documentsKey?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
  searchPlaceholder?: string;
}
