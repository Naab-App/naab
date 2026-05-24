import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildTablePreferencesUpdate,
  scheduleUserPreferencesUpdate
} from '@/lib/convex/user-preferences-sync';
import type { ColumnDef } from '@tanstack/react-table';
import { useLiveUserPreferences } from '@/hooks/core/user-preferences-sync';
import type { TablePreferences } from '@/stores/user-preferences';
import { getTableColumnIdOrEmpty } from '@/utils/common/table-column-id';

const DEBOUNCE_DELAY = 600;

interface ColumnInfo {
  id: string;
  header: string;
}

interface ColumnSettingsPropsHook<TData> {
  tableId: string;
  columns: ColumnDef<TData, unknown>[];
}

export interface ColumnSettingsResultHook {
  columns: ColumnInfo[];
  columnOrder: string[];
  isLoading: boolean;
  reorderColumns: (activeId: string, overId: string) => void;
}

function isUtilityColumn(columnId: string, columnHeader: string): boolean {
  return (
    columnId === '' || columnId === 'actions' || columnHeader.trim() === ''
  );
}

function buildDefaultColumns<TData>(
  rawColumns: ColumnDef<TData, unknown>[]
): ColumnInfo[] {
  return rawColumns
    .map((col) => {
      const id = getTableColumnIdOrEmpty(col);
      const header = typeof col.header === 'string' ? col.header : id;

      return { id, header };
    })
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

function reorderColumnList(
  columns: ColumnInfo[],
  activeId: string,
  overId: string
): ColumnInfo[] {
  const oldIndex = columns.findIndex((col) => col.id === activeId);
  const newIndex = columns.findIndex((col) => col.id === overId);
  if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
    return columns;
  }

  const next = [...columns];
  const [moved] = next.splice(oldIndex, 1);
  if (!moved) {
    return columns;
  }
  next.splice(newIndex, 0, moved);

  return next;
}

export function useColumnSettings<TData>(
  props: ColumnSettingsPropsHook<TData>
): ColumnSettingsResultHook {
  const { tableId, columns: rawColumns } = props;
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

  const persistColumns = useCallback(
    (newColumns: ColumnInfo[]) => {
      scheduleUserPreferencesUpdate(
        buildTablePreferencesUpdate({
          ...tablePreferences,
          [tableId]: {
            columnOrder: newColumns.map((col) => ({ columnId: col.id }))
          }
        }),
        DEBOUNCE_DELAY
      );
    },
    [tableId, tablePreferences]
  );

  const reorderColumns = useCallback(
    (activeId: string, overId: string) => {
      setLocalColumns((prev) => {
        const next = reorderColumnList(prev, activeId, overId);
        if (areColumnLayoutsEqual(prev, next)) {
          return prev;
        }
        persistColumns(next);

        return next;
      });
    },
    [persistColumns]
  );

  const columnOrder = useMemo(
    () => localColumns.map((col) => col.id),
    [localColumns]
  );

  return {
    columns: localColumns,
    columnOrder,
    isLoading: isPreferencesLoading,
    reorderColumns
  };
}
