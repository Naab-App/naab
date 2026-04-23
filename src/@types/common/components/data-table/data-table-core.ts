import type { ResolvedDataTableRowAction } from '@/@types/common/data-table';
import type { getAlignClasses } from '@/components/common/data-table/data-table-core.logic';
import type { Cell, Header } from '@tanstack/react-table';

export interface DataTableCoreLabels {
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
}

export interface HeaderRenderModel<TData> {
  header: Header<TData, unknown>;
  alignClasses: ReturnType<typeof getAlignClasses>;
  width: string | undefined;
  minWidth: string | undefined;
  canSort: boolean;
  canDrag: boolean;
  isPlaceholder: boolean;
  ariaSort: 'ascending' | 'descending' | 'none' | undefined;
}

export interface RowRenderModel<TData> {
  id: string;
  original: TData;
  cells: Cell<TData, unknown>[];
  rowActionItems: ResolvedDataTableRowAction<TData>[];
  showContextMenu: boolean;
  isClickable: boolean;
  isExpanded: boolean;
  canExpand: boolean;
}
