import type { ReactNode } from 'react';
import type { ResolvedDataTableRowAction } from '@/@types/common/data-table';
import { DataTableRowContextMenuItems } from './data-table-row-context-menu-items';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger
} from '@/components/ui/context-menu';

interface DataTableRowContextMenuProps<TData> {
  row: TData;
  actions: ResolvedDataTableRowAction<TData>[];
  children: ReactNode;
}

export function DataTableRowContextMenu<TData>(
  props: DataTableRowContextMenuProps<TData>
) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{props.children}</ContextMenuTrigger>
      <ContextMenuContent>
        <DataTableRowContextMenuItems
          row={props.row}
          actions={props.actions}
        />
      </ContextMenuContent>
    </ContextMenu>
  );
}
