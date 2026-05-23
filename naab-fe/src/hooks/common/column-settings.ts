import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildTablePreferencesUpdate,
  scheduleUserPreferencesUpdate
} from '@/lib/convex/user-preferences-sync';
import { useDebouncer } from '@tanstack/react-pacer';
import type { ColumnDef } from '@tanstack/react-table';
import { useLiveUserPreferences } from '@/hooks/core/user-preferences-sync';
import type { TablePreferences } from '@/stores/user-preferences';
import { getTableColumnIdOrEmpty } from '@/utils/common/table-column-id';

const DEBOUNCE_MS = 600;

interface ColumnInfo {
  id: string;
  header: string;
}

interface ColumnSettingsPropsHook<TData, TValue = unknown> {
  tableId: string;
  columns: ColumnDef<TData, TValue>[];
}

export interface ColumnSettingsResultHook {
  columns: ColumnInfo[];
  columnOrder: string[];
  isLoading: boolean;
  reorderColumns: (activeId: string, overId: string) => void;
}

function getColumnHeader<TData, TValue>(
  column: ColumnDef<TData, TValue>
): string {
  return typeof column.header === 'string'
    ? column.header
    : getTableColumnIdOrEmpty(column);
}

function isUtilityColumn(columnId: string, columnHeader: string): boolean {
  return (
    columnId === '' || columnId === 'actions' || columnHeader.trim() === ''
  );
}

function buildDefaultColumns<TData, TValue>(
  rawColumns: ColumnDef<TData, TValue>[]
): ColumnInfo[] {
  return rawColumns
    .map((col) => ({
      id: getTableColumnIdOrEmpty(col),
      header: getColumnHeader(col)
    }))
    .filter((col) => !isUtilityColumn(col.id, col.header));
}

function mergeWithSavedPreferences(
  defaults: ColumnInfo[],
  savedPreferences: TablePreferences,
  tableId: string
): ColumnInfo[] {
  const savedOrder = savedPreferences[tableId]?.columnOrder;
  if (!savedOrder?.length) {
    return defaults;
  }

  const defaultMap = new Map(defaults.map((col) => [col.id, col]));
  const ordered = savedOrder
    .map((saved) => defaultMap.get(saved.columnId))
    .filter((col): col is ColumnInfo => col !== undefined);
  const savedIds = new Set(savedOrder.map((saved) => saved.columnId));

  return [...ordered, ...defaults.filter((col) => !savedIds.has(col.id))];
}

function areColumnLayoutsEqual(
  left: ColumnInfo[],
  right: ColumnInfo[]
): boolean {
  return (
    left.length === right.length &&
    left.every((col, index) => col.id === right[index]?.id)
  );
}

export function useColumnSettings<TData, TValue = unknown>(
  props: ColumnSettingsPropsHook<TData, TValue>
): ColumnSettingsResultHook {
  const tableId = props.tableId;
  const rawColumns = props.columns;
  const { preferences, isLoading: isPreferencesLoading } =
    useLiveUserPreferences();
  const tablePreferences = preferences?.tablePreferences ?? {};

  const defaultColumns = useMemo(
    () => buildDefaultColumns(rawColumns),
    [rawColumns]
  );

  const [localColumns, setLocalColumns] = useState<ColumnInfo[]>(() =>
    mergeWithSavedPreferences(defaultColumns, tablePreferences, tableId)
  );

  const persistDebouncer = useDebouncer(
    (newColumns: ColumnInfo[]) => {
      scheduleUserPreferencesUpdate(
        buildTablePreferencesUpdate({
          ...tablePreferences,
          [tableId]: {
            columnOrder: newColumns.map((col) => ({ columnId: col.id }))
          }
        }),
        0
      );
    },
    { wait: DEBOUNCE_MS },
    () => null
  );

  useEffect(() => {
    const merged = mergeWithSavedPreferences(
      defaultColumns,
      tablePreferences,
      tableId
    );
    setLocalColumns((prev) =>
      areColumnLayoutsEqual(prev, merged) ? prev : merged
    );
  }, [defaultColumns, tableId, tablePreferences]);

  const reorderColumns = useCallback(
    (activeId: string, overId: string) => {
      setLocalColumns((prev) => {
        const oldIndex = prev.findIndex((col) => col.id === activeId);
        const newIndex = prev.findIndex((col) => col.id === overId);
        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
          return prev;
        }

        const next = [...prev];
        const [moved] = next.splice(oldIndex, 1);
        next.splice(newIndex, 0, moved);

        persistDebouncer.maybeExecute(next);

        return next;
      });
    },
    [persistDebouncer]
  );

  return {
    columns: localColumns,
    columnOrder: localColumns.map((col) => col.id),
    isLoading: isPreferencesLoading,
    reorderColumns
  };
}
