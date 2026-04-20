import type { ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import type { ColumnDef, Table } from '@tanstack/react-table';

export interface DataTableTab {
  label: string;
  value: string;
}

export interface DataTableTabsConfig<TData> {
  field: keyof TData;
  tabs: DataTableTab[];
  allLabel?: string;
  tabMinWidth?: number;
  tabMaxWidth?: number;
}

export interface DataTableAction {
  label: string;
  onClick: () => void;
  icon?: Icon;
  loading?: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

export type DataTableInlineButtonVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'success'
  | 'emptyDestructive';

export type DataTableRowActionIcon = Icon | ReactNode;

export interface DataTableRowAction<TData> {
  key: string;
  label: string;
  onClick: (row: TData) => void;
  icon?: DataTableRowActionIcon;
  destructive?: boolean;
  disabled?: boolean | ((row: TData) => boolean);
  disabledReason?: string;
  hidden?: boolean | ((row: TData) => boolean);
  hideInInline?: boolean | ((row: TData) => boolean);
  hideInDropdown?: boolean | ((row: TData) => boolean);
  separatorBefore?: boolean;
  inlineButtonVariant?: DataTableInlineButtonVariant;
  inlineButtonClassName?: string;
  inlineButtonSize?: 'equal' | 'sm';
}

export interface ResolvedDataTableRowAction<TData> extends Omit<
  DataTableRowAction<TData>,
  'disabled' | 'hidden' | 'hideInInline' | 'hideInDropdown'
> {
  disabled: boolean;
  hideInInline: boolean;
  hideInDropdown: boolean;
}

export interface DataTableRowActionsConfig<TData> {
  mode: 'menu' | 'inline';
  inlineStyle?: 'icon' | 'text';
  enableRowContextMenu?: boolean;
  menuWidthClassName?: string;
  actionsColumnWidth?: number;
  getActions: (row: TData) => DataTableRowAction<TData>[];
}

export type { ColumnDef, Table };
